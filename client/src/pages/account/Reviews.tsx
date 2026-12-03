import { Link } from 'react-router-dom'
import { MessageSquare, Star } from 'lucide-react'
import { api } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Badge, EmptyState, Skeleton } from '@/components/ui/data'
import { Button } from '@/components/ui/button'
import { RatingStars } from '@/components/product/ProductBits'
import { formatDate, titleCase } from '@/lib/utils'
import type { Review } from '@/lib/types'

type EligibleItem = {
  orderItemId: string
  orderNumber: string
  productId: string
  name: string
  image: string | null
  purchasedAt: string
}

const statusTone = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'danger' } as const

export function AccountReviewsPage() {
  const mine = useAsync(() => api.get<{ reviews: Review[] }>('/reviews/mine'), [])
  const eligible = useAsync(() => api.get<{ items: EligibleItem[] }>('/reviews/eligible'), [])

  return (
    <div>
      <header>
        <p className="eyebrow">Feedback</p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">Your reviews</h1>
        <p className="mt-1.5 text-sm text-ink-muted">Reviews are published after moderation. Verified purchases are labelled.</p>
      </header>

      {eligible.data && eligible.data.items.length > 0 ? (
        <section className="mt-6 rounded-2xl border border-line bg-surface p-4">
          <h2 className="font-display text-[15px] font-semibold">Waiting for your review</h2>
          <ul className="mt-3 space-y-2">
            {eligible.data.items.map((item) => (
              <li key={item.orderItemId} className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-2.5">
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface-alt">
                  {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-ink-muted">Order {item.orderNumber} · {formatDate(item.purchasedAt)}</p>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link to={`/product/${item.productId}`}>
                    <Star className="h-3.5 w-3.5" /> Write review
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-6">
        {mine.loading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, index) => (
              <Skeleton key={index} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : mine.data && mine.data.reviews.length > 0 ? (
          <ul className="space-y-3">
            {mine.data.reviews.map((review) => (
              <li key={review.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <RatingStars average={review.rating} />
                    {review.status ? <Badge tone={statusTone[review.status]}>{titleCase(review.status)}</Badge> : null}
                    {review.isVerified ? <Badge tone="success">Verified</Badge> : null}
                  </div>
                  <span className="text-xs text-ink-faint">{formatDate(review.createdAt)}</span>
                </div>
                {review.product ? (
                  <Link to={`/product/${review.product.slug}`} className="mt-2 block text-xs text-ink-muted hover:text-ink hover:underline">
                    {review.product.name}
                  </Link>
                ) : null}
                {review.title ? <p className="mt-1.5 font-display text-[15px] font-semibold">{review.title}</p> : null}
                <p className="mt-1 text-[15px] leading-relaxed text-ink-muted">{review.body}</p>
                {review.adminNote ? (
                  <p className="mt-2 rounded-lg bg-surface-alt px-2.5 py-2 text-xs text-ink-muted">Moderator note: {review.adminNote}</p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<MessageSquare className="h-5 w-5" />}
            title="No reviews yet"
            description="Once you’ve received a product you can share a review from its page."
            action={
              <Button asChild variant="outline">
                <Link to="/account/deliveries">See your deliveries</Link>
              </Button>
            }
          />
        )}
      </section>
    </div>
  )
}
