import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Check, MessageSquare, Trash2, X } from 'lucide-react'
import { api, errorMessage, query } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Badge, Pagination, Skeleton } from '@/components/ui/data'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { RatingStars } from '@/components/product/ProductBits'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import { cn, formatDate, titleCase } from '@/lib/utils'
import type { Pagination as PaginationType, Review } from '@/lib/types'

type AdminReview = Review & {
  authorEmail?: string | null
  product: { id: string; name: string; slug: string }
  orderNumber?: string | null
}

const tone = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'danger' } as const

export function AdminReviewsPage() {
  const [status, setStatus] = useState('PENDING')
  const [rating, setRating] = useState('')
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState('')

  const { data, loading, reload } = useAsync(
    () => api.get<{ reviews: AdminReview[]; counts: Record<string, number>; pagination: PaginationType }>(`/admin/reviews${query({ status, rating, page })}`),
    [status, rating, page],
  )

  const act = async (review: AdminReview, action: 'approve' | 'reject' | 'delete') => {
    setBusy(review.id + action)
    try {
      await api.post(`/admin/reviews/${review.id}/action`, { action, note: '' })
      toast.success(action === 'delete' ? 'Review deleted' : `Review ${action}d`)
      reload()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy('')
    }
  }

  const counts = data?.counts ?? {}

  return (
    <div className="space-y-5">
      <AdminPageHeader title="Reviews" description="Moderate customer feedback before it appears on the storefront." />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3">
        {['PENDING', 'APPROVED', 'REJECTED'].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setStatus(value)
              setPage(1)
            }}
            className={cn(
              'rounded-full border px-3 py-1.5 text-xs transition-colors',
              status === value ? 'border-brand bg-brand text-white' : 'border-line text-ink-muted hover:text-ink',
            )}
          >
            {titleCase(value)} {counts[value] ? <span className="ml-1 text-xs opacity-70">{counts[value]}</span> : null}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setStatus('')
            setPage(1)
          }}
          className={cn('rounded-full border px-3 py-1.5 text-xs', !status ? 'border-brand bg-brand text-white' : 'border-line text-ink-muted')}
        >
          All
        </button>
        <div className="ml-auto">
          <Select
            value={rating}
            onValueChange={(value) => {
              setRating(value)
              setPage(1)
            }}
            options={[
              { value: '', label: 'All ratings' },
              ...[5, 4, 3, 2, 1].map((value) => ({ value: String(value), label: `${value} star${value === 1 ? '' : 's'}` })),
            ]}
            className="h-9 w-36"
            aria-label="Filter by rating"
          />
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-32 w-full rounded-xl" />)
        ) : data && data.reviews.length > 0 ? (
          data.reviews.map((review) => (
            <article key={review.id} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <RatingStars average={review.rating} />
                    {review.status ? <Badge tone={tone[review.status]}>{titleCase(review.status)}</Badge> : null}
                    {review.isVerified ? <Badge tone="outline">Verified</Badge> : null}
                    {review.isDemo ? <Badge tone="outline">Demo</Badge> : null}
                  </div>
                  <p className="mt-1.5 text-xs text-ink-muted">
                    {review.authorName}
                    {review.authorEmail ? ` · ${review.authorEmail}` : ''} · {formatDate(review.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {review.status !== 'APPROVED' ? (
                    <Button size="sm" variant="outline" onClick={() => void act(review, 'approve')} disabled={busy === review.id + 'approve'}>
                      <Check className="h-3.5 w-3.5" /> Approve
                    </Button>
                  ) : null}
                  {review.status !== 'REJECTED' ? (
                    <Button size="sm" variant="ghost" onClick={() => void act(review, 'reject')} disabled={busy === review.id + 'reject'}>
                      <X className="h-3.5 w-3.5" /> Reject
                    </Button>
                  ) : null}
                  <Button size="icon-sm" variant="ghost" onClick={() => void act(review, 'delete')} disabled={busy === review.id + 'delete'} aria-label="Delete review">
                    <Trash2 className="h-3.5 w-3.5 text-brand" />
                  </Button>
                </div>
              </div>
              {review.title ? <p className="mt-2 font-display text-[15px] font-semibold">{review.title}</p> : null}
              <p className="mt-1 text-[15px] leading-relaxed text-ink-muted">{review.body}</p>
              <p className="mt-2 text-xs text-ink-faint">
                <Link to={`/product/${review.product.slug}`} className="hover:text-ink hover:underline">
                  {review.product.name}
                </Link>
                {review.orderNumber ? ` · Order ${review.orderNumber}` : ''}
              </p>
            </article>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-line-strong bg-surface p-12 text-center">
            <MessageSquare className="mx-auto h-5 w-5 text-ink-faint" />
            <p className="mt-2 text-sm text-ink-muted">Nothing to moderate in this view.</p>
          </div>
        )}
      </div>

      {data ? <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} /> : null}
    </div>
  )
}
