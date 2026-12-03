import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Download,
  Heart,
  ImageOff,
  KeyRound,
  Loader2,
  MessageSquare,
  ShieldCheck,
  Truck,
} from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { useCart } from '@/providers/cart'
import { useAuth } from '@/providers/auth'
import { Button } from '@/components/ui/button'
import { Badge, EmptyState, Skeleton } from '@/components/ui/data'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, FormError, Input, Textarea } from '@/components/ui/form'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { PriceTag, QuantityStepper, RatingStars, StockPill } from '@/components/product/ProductBits'
import { ProductGrid } from '@/components/product/ProductGrid'
import { cn, formatDate } from '@/lib/utils'
import type { Product, ProductDetail, Review, ReviewSummary } from '@/lib/types'

type ProductPayload = {
  product: ProductDetail
  related: Product[]
  reviews: Review[]
  reviewSummary: ReviewSummary
}

const reviewFormSchema = z.object({
  rating: z.coerce.number().min(1, 'Choose a rating').max(5),
  title: z.string().max(120).optional(),
  body: z.string().min(20, 'Please write at least 20 characters').max(2000),
})
type ReviewForm = z.infer<typeof reviewFormSchema>

export function ProductPage() {
  const { slug = '' } = useParams()
  const { money } = useStore()
  const { add } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data, loading, error, reload } = useAsync<ProductPayload>(() => api.get<ProductPayload>(`/products/${slug}`), [slug])
  const [activeImage, setActiveImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [variantId, setVariantId] = useState<string | null>(null)
  const [wishlistBusy, setWishlistBusy] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)

  const product = data?.product
  const variants = useMemo(() => {
    const groups = new Map<string, { id: string; value: string; priceCents: number; inStock: boolean }[]>()
    for (const variant of product?.variants ?? []) {
      const list = groups.get(variant.name) ?? []
      list.push(variant)
      groups.set(variant.name, list)
    }
    return [...groups.entries()]
  }, [product?.variants])

  const selectedVariant = product?.variants.find((variant) => variant.id === variantId) ?? null
  const unitPrice = selectedVariant?.priceCents ?? product?.priceCents ?? 0
  const soldOut = selectedVariant ? !selectedVariant.inStock : product?.stock.level === 'out_of_stock'

  if (loading) {
    return (
      <div className="container grid gap-10 py-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <Skeleton className="aspect-square w-full rounded-2xl" />
        <div className="min-w-0 space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-56" />
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="container py-20">
        <EmptyState
          title="This product isn’t available"
          description={error ?? 'It may have been archived or the link is incorrect.'}
          action={
            <Button asChild>
              <Link to="/shop">Back to the catalogue</Link>
            </Button>
          }
        />
      </div>
    )
  }

  const images = product.images.length > 0 ? product.images : []
  const currentImage = images[activeImage] ?? images[0]

  const handleAdd = async (goToCheckout = false) => {
    if (variants.length > 0 && !variantId) {
      toast.error('Choose an option first')
      return
    }
    const ok = await add(product.id, quantity, variantId)
    if (ok && goToCheckout) navigate('/checkout')
  }

  const handleWishlist = async () => {
    if (!user) {
      toast.error('Sign in to save products')
      navigate('/login', { state: { from: `/product/${product.slug}` } })
      return
    }
    setWishlistBusy(true)
    try {
      await api.post('/wishlist', { productId: product.id })
      toast.success('Saved to your wishlist')
    } catch (wishError) {
      toast.error(errorMessage(wishError))
    } finally {
      setWishlistBusy(false)
    }
  }

  return (
    <div className="pb-20">
      <div className="container pt-5">
        <Link to="/shop" className="inline-flex items-center gap-1.5 text-xs text-ink-muted transition-colors hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to catalogue
        </Link>
      </div>

      <div className="container mt-5 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-start lg:gap-12 xl:gap-16">
        <div className="min-w-0">
          <div className="overflow-hidden rounded-2xl border border-line bg-surface-alt">
            <div className="relative aspect-square w-full">
              {currentImage ? (
                <img
                  src={currentImage.url}
                  alt={currentImage.alt ?? product.name}
                  className="absolute inset-0 h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-ink-faint">
                  <ImageOff className="h-8 w-8" aria-hidden />
                  <span className="sr-only">No product image available</span>
                </div>
              )}
            </div>
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1 no-scrollbar">
              {images.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={cn(
                    'h-16 w-16 shrink-0 overflow-hidden rounded-xl border bg-surface-alt transition-all sm:h-20 sm:w-20',
                    index === activeImage ? 'border-brand ring-1 ring-brand' : 'border-line hover:border-line-strong',
                  )}
                  aria-label={`View image ${index + 1}`}
                  aria-current={index === activeImage}
                >
                  <img src={image.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Truck, title: product.deliveryLabel, copy: 'Delivery details in your account' },
              { icon: ShieldCheck, title: 'Buyer protection', copy: 'Issues resolved by our team' },
              { icon: KeyRound, title: 'Genuine sourcing', copy: 'Verified before listing' },
            ].map((item) => (
              <div key={item.title} className="min-w-0 rounded-xl border border-line bg-surface p-3.5">
                <item.icon className="h-4 w-4 text-ink-muted" aria-hidden />
                <p className="mt-2 break-words text-[13px] font-medium text-ink">{item.title}</p>
                <p className="mt-0.5 break-words text-[13px] leading-relaxed text-ink-faint">{item.copy}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/category/${product.category.slug}`} className="text-xs font-medium tracking-[0.01em] text-ink-faint hover:text-ink">
              {product.category.name}
            </Link>
            <span className="text-ink-faint" aria-hidden>·</span>
            <StockPill level={product.stock.level} />
            {product.isFeatured ? <Badge tone="outline">Featured</Badge> : null}
          </div>

          <h1 className="mt-3 font-display text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-[34px] xl:text-[36px]">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            <RatingStars average={product.rating.average} count={product.rating.count} size="md" />
            {product.salesCount > 0 ? <span className="text-xs text-ink-faint">{product.salesCount} sold</span> : null}
            {product.sku ? <span className="text-xs text-ink-faint">SKU {product.sku}</span> : null}
          </div>

          <p className="mt-4 break-words text-base leading-[1.7] text-ink-muted">{product.shortDescription}</p>

          <div className="mt-6 flex flex-wrap items-end gap-x-3 gap-y-2">
            <PriceTag cents={unitPrice} compareAt={product.compareAtCents} format={money} size="lg" />
            {product.discountPercent ? <Badge tone="brand">Save {product.discountPercent}%</Badge> : null}
          </div>
          <p className="mt-1.5 text-xs text-ink-faint">One-time payment · {product.deliveryLabel}</p>

          {variants.length > 0 ? (
            <div className="mt-7 space-y-4">
              {variants.map(([name, options]) => (
                <div key={name}>
                  <p className="text-xs font-medium tracking-[0.01em] text-ink-faint">{name}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {options.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setVariantId(option.id)}
                        disabled={!option.inStock}
                        className={cn(
                          'rounded-xl border px-3.5 py-2 text-sm transition-all',
                          variantId === option.id
                            ? 'border-brand bg-brand text-white'
                            : 'border-line text-ink hover:border-brand/50',
                          !option.inStock && 'cursor-not-allowed border-dashed text-ink-faint line-through',
                        )}
                      >
                        {option.value}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <QuantityStepper value={quantity} onChange={setQuantity} max={10} disabled={soldOut} />
            <Button size="lg" className="w-full min-w-0 sm:flex-1" onClick={() => void handleAdd()} disabled={soldOut}>
              {soldOut ? 'Out of stock' : `Add to cart · ${money(unitPrice * quantity)}`}
            </Button>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <Button variant="outline" className="min-w-0 flex-1" onClick={() => void handleAdd(true)} disabled={soldOut}>
              Buy now
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11"
              onClick={() => void handleWishlist()}
              disabled={wishlistBusy}
              aria-label="Save to wishlist"
            >
              {wishlistBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className="h-4 w-4" />}
            </Button>
          </div>

          <div className="mt-6 rounded-2xl border border-line bg-surface-alt/60 p-4 text-[15px] leading-relaxed text-ink-muted">
            <p className="flex items-start gap-2">
              <Download className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
              <span className="min-w-0 break-words">
                After payment is confirmed, delivery details appear in{' '}
                <Link to="/account/orders" className="underline underline-offset-4 hover:text-ink">
                  your orders
                </Link>{' '}
                and are emailed to you.
              </span>
            </p>
          </div>

          <Accordion type="single" collapsible defaultValue="overview" className="mt-8 border-t border-line">
            <AccordionItem value="overview">
              <AccordionTrigger>Product details</AccordionTrigger>
              <AccordionContent>
                <p className="whitespace-pre-line break-words">{product.description}</p>
                {product.features.length > 0 ? (
                  <ul className="mt-4 space-y-2">
                    {product.features.map((feature) => (
                      <li key={feature.title} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
                        <span className="min-w-0 break-words">
                          <span className="font-medium text-ink">{feature.title}</span>
                          {feature.description ? <span className="text-ink-muted"> — {feature.description}</span> : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </AccordionContent>
            </AccordionItem>
            {product.specs.length > 0 ? (
              <AccordionItem value="specs">
                <AccordionTrigger>Specifications</AccordionTrigger>
                <AccordionContent>
                  <dl className="divide-y divide-line">
                    {product.specs.map((spec) => (
                      <div key={spec.label} className="flex justify-between gap-6 py-2.5">
                        <dt className="min-w-0 break-words text-ink-muted">{spec.label}</dt>
                        <dd className="min-w-0 break-words text-right text-ink">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                </AccordionContent>
              </AccordionItem>
            ) : null}
            {product.faqs.length > 0 ? (
              <AccordionItem value="faqs">
                <AccordionTrigger>Product questions</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4">
                    {product.faqs.map((faq) => (
                      <div key={faq.id}>
                        <p className="font-medium text-ink">{faq.question}</p>
                        <p className="mt-1">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ) : null}
          </Accordion>
        </div>
      </div>

      <section className="container mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Reviews</p>
            <h2 className="mt-2 font-display text-[26px] font-semibold">Customer feedback</h2>
          </div>
          <Button
            variant="outline"
            onClick={() => (user ? setReviewOpen(true) : navigate('/login', { state: { from: `/product/${product.slug}` } }))}
          >
            <MessageSquare className="h-4 w-4" /> Write a review
          </Button>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="font-display text-[34px] font-semibold tracking-[-0.02em]">{data?.reviewSummary.average.toFixed(1) ?? '0.0'}</p>
            <div className="mt-1.5">
              <RatingStars average={data?.reviewSummary.average ?? 0} count={data?.reviewSummary.count} />
            </div>
            <div className="mt-4 space-y-1.5">
              {data?.reviewSummary.distribution.map((row) => (
                <div key={row.rating} className="flex items-center gap-2 text-xs text-ink-muted">
                  <span className="w-3">{row.rating}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunken">
                    <div
                      className="h-full rounded-full bg-[#E7B23B]"
                      style={{ width: `${data.reviewSummary.count ? (row.count / data.reviewSummary.count) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="w-6 text-right tabular-nums">{row.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0">
            {data && data.reviews.length > 0 ? (
              <ul className="divide-y divide-line">
                {data.reviews.map((review) => (
                  <li key={review.id} className="py-5 first:pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <RatingStars average={review.rating} />
                        {review.isVerified ? (
                          <Badge tone="success">
                            <BadgeCheck className="h-3 w-3" /> Verified buyer
                          </Badge>
                        ) : null}
                        {review.isDemo ? <Badge tone="outline">Demo review</Badge> : null}
                      </div>
                      <span className="text-xs text-ink-faint">{formatDate(review.createdAt)}</span>
                    </div>
                    {review.title ? <p className="mt-2 font-display text-[15px] font-semibold">{review.title}</p> : null}
                    <p className="mt-1 break-words text-[15px] leading-relaxed text-ink-muted">{review.body}</p>
                    <p className="mt-2 text-xs text-ink-faint">— {review.authorName}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<MessageSquare className="h-5 w-5" />}
                title="No reviews yet"
                description="Bought this product? Share how it went — reviews are published after moderation."
              />
            )}
          </div>
        </div>
      </section>

      {data && data.related.length > 0 ? (
        <section className="container mt-16">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">You may also like</p>
              <h2 className="mt-2 font-display text-[26px] font-semibold">More in {product.category.name}</h2>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to={`/category/${product.category.slug}`}>View category</Link>
            </Button>
          </div>
          <div className="mt-7">
            <ProductGrid products={data.related} />
          </div>
        </section>
      ) : null}

      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent title="Write a review" description={`Share your experience with ${product.name}. Reviews appear after moderation.`}>
          <ReviewForm productId={product.id} onDone={() => { setReviewOpen(false); void reload() }} />
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ReviewForm({ productId, onDone }: { productId: string; onDone: () => void }) {
  const [rating, setRating] = useState(5)
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReviewForm>({ resolver: zodResolver(reviewFormSchema), defaultValues: { rating: 5, title: '', body: '' } })

  const submit = handleSubmit(async (values) => {
    setServerError('')
    try {
      const data = await api.post<{ message: string }>('/reviews', { productId, ...values, rating })
      toast.success(data.message ?? 'Review submitted')
      onDone()
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {serverError ? <FormError>{serverError}</FormError> : null}
      <div>
        <p className="text-[13px] font-medium text-ink">Your rating</p>
        <div className="mt-2 flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              className="rounded-md p-1"
              aria-label={`${value} star${value === 1 ? '' : 's'}`}
              aria-pressed={rating === value}
            >
              <svg viewBox="0 0 24 24" className={cn('h-6 w-6', value <= rating ? 'fill-[#E7B23B] text-[#E7B23B]' : 'fill-transparent text-line-strong')} strokeWidth={1.5} stroke="currentColor">
                <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.6 6.1 20.7l1.2-6.6L2.5 9.5l6.6-.9L12 2.5z" />
              </svg>
            </button>
          ))}
          {rating === 0 ? <span className="text-xs text-destructive">{errors.rating?.message}</span> : null}
        </div>
      </div>
      <Field label="Title" htmlFor="review-title" hint="Optional — a short summary.">
        <Input id="review-title" placeholder="Smooth purchase, delivered fast" {...register('title')} />
      </Field>
      <Field label="Review" htmlFor="review-body" error={errors.body?.message} required>
        <Textarea id="review-body" placeholder="What did you buy and how was the experience?" invalid={Boolean(errors.body)} {...register('body')} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Submit review
        </Button>
      </div>
    </form>
  )
}
