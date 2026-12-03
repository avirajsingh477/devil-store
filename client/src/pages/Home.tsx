import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CreditCard,
  FolderTree,
  Headphones,
  KeyRound,
  PackagePlus,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react'
import { api } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { useAuth } from '@/providers/auth'
import { Button } from '@/components/ui/button'
import { Badge, Skeleton } from '@/components/ui/data'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { NumberTicker } from '@/components/motion/NumberTicker'
import { Reveal } from '@/components/motion/Reveal'
import Shuffle from '@/components/ui/Shuffle'
import InfiniteSpiral from '@/components/ui/InfiniteSpiral'
import { buildSpiralItems } from '@/lib/spiral'
import { SectionHeading, RatingStars, PriceTag } from '@/components/product/ProductBits'
import { ProductGrid } from '@/components/product/ProductGrid'
import { PopularCategories } from '@/components/category/PopularCategories'
import { WinterHeroDecor } from '@/seasonal/WinterHeroDecor'
import { WinterSectionEdge } from '@/seasonal/WinterSectionEdge'
import type { Category, Product, ProductDetail, Review, StoreSettings } from '@/lib/types'

type HomePayload = {
  settings: StoreSettings
  categories: Category[]
  bestSellers: Product[]
  newArrivals: Product[]
  featured: ProductDetail | null
  reviews: (Review & { product: { name: string; slug: string } })[]
  faqs: { id: string; question: string; answer: string }[]
  stats: { productCount: number; reviewCount: number; averageRating: number }
}

const trustPoints = [
  { icon: Zap, label: 'Instant digital delivery' },
  { icon: BadgeCheck, label: 'Verified products only' },
  { icon: ShieldCheck, label: 'Buyer protection' },
  { icon: Headphones, label: 'Human support' },
  { icon: KeyRound, label: 'Secure keys & licenses' },
  { icon: CreditCard, label: 'Manual payment confirmation' },
]

export function HomePage() {
  const { money } = useStore()
  const { user } = useAuth()
  const { data, loading } = useAsync(() => api.get<HomePayload>('/home'), [])
  const settings = data?.settings

  const categories = data?.categories ?? []
  const bestSellers = data?.bestSellers ?? []
  const newArrivals = data?.newArrivals ?? []
  const featured = data?.featured ?? null
  const showLoading = loading
  const heroProducts = [...bestSellers, ...newArrivals]
  const catalogueEmpty = !showLoading && categories.length === 0 && heroProducts.length === 0
  const isAdmin = Boolean(user && ['MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER'].includes(user.role))

  return (
    <>
      <Hero
        eyebrow={settings?.homepage?.heroEyebrow ?? 'Digital goods, done properly'}
        title={settings?.homepage?.heroTitle ?? 'Your digital world. Upgraded.'}
        description={
          settings?.homepage?.heroDescription ??
          'Premium game keys, software licenses and creator tools — sourced with care, delivered fast, backed by real support.'
        }
        products={heroProducts}
        loading={showLoading}
      />

      <section className="border-y border-line bg-surface py-4">
        <div className="container grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-3">
          {trustPoints.map((point) => (
            <span key={point.label} className="flex items-center gap-2 text-[13px] text-ink-muted">
              <point.icon className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
              {point.label}
            </span>
          ))}
        </div>
      </section>

      {showLoading || categories.length > 0 ? (
        <PopularCategories categories={categories} loading={showLoading} />
      ) : null}

      {catalogueEmpty ? (
        <section className="container py-16 sm:py-20">
          <div className="mx-auto max-w-2xl rounded-2xl border border-line bg-surface px-6 py-12 text-center sm:px-12">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface-alt text-ink-muted">
              <PackagePlus className="h-5 w-5" aria-hidden />
            </span>
            <h2 className="mt-5 font-display text-[26px] font-semibold tracking-[-0.02em]">No products available yet</h2>
            <p className="mx-auto mt-2.5 max-w-md text-[15px] leading-relaxed text-ink-muted">
              The catalogue is empty. New products will appear here as soon as they are published.
            </p>
            {isAdmin ? (
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Button asChild>
                  <Link to="/admin/products/new">
                    <PackagePlus className="h-4 w-4" /> Add product
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/admin/categories">
                    <FolderTree className="h-4 w-4" /> Create category
                  </Link>
                </Button>
              </div>
            ) : (
              <Button asChild variant="outline" className="mt-7">
                <Link to="/support">Contact support</Link>
              </Button>
            )}
          </div>
        </section>
      ) : null}

      {bestSellers.length > 0 ? (
        <section className="relative overflow-hidden bg-surface-alt/60 py-16 sm:py-20">
          <WinterSectionEdge />
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow="Best sellers"
                title="The products people keep coming back for"
                description="Ranked by confirmed sales — not by who paid for placement."
                action={
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/shop?sort=best-selling">
                      View all <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                }
              />
            </Reveal>
            <div className="mt-9">
              <ProductGrid products={bestSellers} loading={showLoading} />
            </div>
          </div>
        </section>
      ) : null}

      {featured ? (
        <section className="container py-16 sm:py-20">
          <Reveal>
            <div className="grid overflow-hidden rounded-2xl border border-line bg-surface lg:grid-cols-2">
              <div className="relative min-h-[320px] bg-surface-alt">
                {featured.images[0] ? (
                  <img
                    src={featured.images[0].url}
                    alt={featured.images[0].alt ?? featured.name}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : null}
                <div className="absolute left-5 top-5">
                  <Badge tone="neutral" className="bg-surface/95">
                    <Sparkles className="h-3 w-3" /> Featured
                  </Badge>
                </div>
              </div>
              <div className="flex flex-col justify-center p-7 sm:p-10">
                <p className="eyebrow">{featured.category.name}</p>
                <h2 className="mt-2.5 font-display text-[28px] font-semibold leading-[1.15] sm:text-[32px]">
                  {featured.name}
                </h2>
                <p className="mt-3 max-w-md text-base leading-[1.7] text-ink-muted">{featured.shortDescription}</p>
                <ul className="mt-6 space-y-2.5">
                  {featured.features.slice(0, 4).map((feature) => (
                    <li key={feature.title} className="flex items-start gap-2.5 text-sm text-ink-soft">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
                      <span>
                        <span className="font-medium text-ink">{feature.title}</span>
                        {feature.description ? <span className="text-ink-muted"> — {feature.description}</span> : null}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <PriceTag cents={featured.priceCents} compareAt={featured.compareAtCents} format={money} size="lg" />
                  <Button asChild className="seasonal-cta">
                    <Link to={`/product/${featured.slug}`}>
                      View product <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      ) : null}

      {newArrivals.length > 0 ? (
        <section className="container pb-16 sm:pb-20">
          <Reveal>
            <SectionHeading
              eyebrow="New arrivals"
              title="Fresh in the store"
              description="Recently published products, checked and priced before they go live."
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link to="/shop?sort=newest">
                    Browse new <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              }
            />
          </Reveal>
          <div className="mt-9">
            <ProductGrid products={newArrivals} loading={showLoading} />
          </div>
        </section>
      ) : null}

      {data && data.stats.reviewCount > 0 ? (
        <section className="border-y border-line bg-surface-sunken py-14 text-white">
          <div className="container grid gap-8 sm:grid-cols-3">
            {[
              { value: data.stats.productCount, label: 'Products in the catalogue', suffix: '' },
              { value: data.stats.reviewCount, label: 'Verified customer reviews', suffix: '' },
              { value: data.stats.averageRating, label: 'Average rating out of 5', suffix: '/5', decimals: 1 },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="font-display text-[34px] font-semibold tracking-[-0.02em] text-white">
                  <NumberTicker value={stat.value} suffix={stat.suffix} decimals={stat.decimals ?? 0} />
                </p>
                <p className="mt-1.5 text-sm text-white/55">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {data && data.reviews.length > 0 ? (
        <section className="container py-16 sm:py-20">
          <Reveal>
            <SectionHeading
              eyebrow="Customer reviews"
              title="What buyers actually say"
              description="Reviews are moderated before publishing. Demo reviews are clearly labelled."
            />
          </Reveal>
          <div className="mt-8 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {data.reviews.slice(0, 6).map((review, index) => (
              <Reveal key={review.id} delay={index * 0.05}>
                <figure className="flex h-full flex-col border-t border-line py-5">
                  <RatingStars average={review.rating} />
                  <blockquote className="mt-3 flex-1">
                    {review.title ? <p className="font-display text-[15px] font-semibold text-ink">{review.title}</p> : null}
                    <p className="mt-1.5 line-clamp-4 text-[15px] leading-relaxed text-ink-muted">{review.body}</p>
                  </blockquote>
                  <figcaption className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3.5 text-xs text-ink-faint">
                    <span>
                      {review.authorName}
                      {review.isVerified ? (
                        <span className="ml-1.5 inline-flex items-center gap-1 text-emerald-400">
                          <BadgeCheck className="h-3.5 w-3.5" /> Verified
                        </span>
                      ) : null}
                    </span>
                    {review.isDemo ? <Badge tone="outline">Demo review</Badge> : null}
                  </figcaption>
                  <Link to={`/product/${review.product.slug}`} className="mt-2 truncate text-xs text-ink-muted hover:text-ink hover:underline">
                    {review.product.name}
                  </Link>
                </figure>
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      {data && data.faqs.length > 0 ? (
        <section className="bg-surface-alt/60 py-16 sm:py-20">
          <div className="container grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <Reveal>
              <p className="eyebrow">Questions</p>
              <h2 className="mt-2.5 font-display text-3xl font-semibold leading-tight">Everything you need to know</h2>
              <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-ink-muted">
                Still unsure about something? Our team answers every ticket personally.
              </p>
              <Button asChild variant="outline" className="mt-5">
                <Link to="/support">
                  <Headphones className="h-4 w-4" /> Contact support
                </Link>
              </Button>
            </Reveal>
            <Reveal delay={0.1}>
              <Accordion type="single" collapsible className="border-t border-line">
                {data.faqs.map((faq) => (
                  <AccordionItem key={faq.id} value={faq.id}>
                    <AccordionTrigger>{faq.question}</AccordionTrigger>
                    <AccordionContent>{faq.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Reveal>
          </div>
        </section>
      ) : null}

      <section className="border-y border-line bg-surface">
        <div className="container flex flex-col gap-7 py-12 sm:py-14 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow">Ready when you are</p>
            <h2 className="mt-2 font-display text-[26px] font-semibold leading-[1.18] sm:text-[30px]">
              Upgrade your setup today
            </h2>
            <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-ink-muted">
              Browse the full catalogue, pay securely, and receive your delivery details from our team.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/shop">
                Shop the catalogue <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/faq">Read the FAQ</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  )
}

function Hero({
  eyebrow,
  title,
  description,
  products,
  loading,
}: {
  eyebrow: string
  title: string
  description: string
  products: Product[]
  loading: boolean
}) {
  const spiralItems = useMemo(() => buildSpiralItems(products), [products])

  return (
    <section className="relative overflow-hidden border-b border-line">
      <WinterHeroDecor />
      <div className="container relative grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium tracking-[0.01em] text-ink-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
            {eyebrow}
          </span>
          <h1 className="mt-5 max-w-xl font-display text-[36px] font-semibold leading-[1.06] tracking-[-0.03em] sm:text-[46px] lg:text-[52px]">
            <Shuffle
              tag="span"
              text={title}
              className="hero-tagline"
              textAlign="left"
              effect="slide"
              shuffleDirection="right"
              duration={0.4}
              shuffleTimes={2}
              animationMode="evenodd"
              stagger={0.035}
              ease="power3.out"
              triggerOnce
              triggerOnHover
              hoverRadius={0}
              motionBlur={false}
              respectReducedMotion
              accentColor="#ff3333"
              threshold={0.1}
            />
          </h1>
          <p className="mt-4 max-w-lg text-[15px] leading-[1.7] text-ink-muted">{description}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="seasonal-cta">
              <Link to="/shop">
                Shop all products <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/shop?sort=best-selling">See best sellers</Link>
            </Button>
          </div>
          <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-4">
            {[
              { icon: Zap, title: 'Fast delivery', copy: 'Digital orders handled same day' },
              { icon: ShieldCheck, title: 'Safe checkout', copy: 'Manual payment verification' },
              { icon: Star, title: 'Real reviews', copy: 'Moderated before publishing' },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-2.5">
                <item.icon className="mt-0.5 h-4 w-4 text-ink-faint" aria-hidden />
                <div>
                  <dt className="text-sm font-medium text-ink">{item.title}</dt>
                  <dd className="text-[13px] text-ink-muted">{item.copy}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative">
          <div className="relative h-[380px] sm:h-[460px] lg:h-[510px]">
            {loading ? (
              <Skeleton className="h-full w-full rounded-2xl" />
            ) : spiralItems.length > 0 ? (
              <InfiniteSpiral
                items={spiralItems}
                animationMode="all"
                speed={0.45}
                radius={190}
                cardWidth={104}
                cardHeight={104}
                verticalSpacing={58}
                cardsPerTurn={7}
                centerScale={1.25}
                cardRadius={14}
                edgeBlur={4}
                perspective={1100}
                pauseOnHover
              />
            ) : (
              <div className="flex h-full items-center justify-center rounded-2xl border border-line bg-surface p-8 text-center text-sm text-ink-muted">
                No products available yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
