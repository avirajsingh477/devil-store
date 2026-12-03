import { Link } from 'react-router-dom'
import { Download, PackageCheck } from 'lucide-react'
import { api } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Button } from '@/components/ui/button'
import { EmptyState, Skeleton } from '@/components/ui/data'
import { formatDate, titleCase } from '@/lib/utils'

type DeliveredItem = {
  id: string
  name: string
  slug: string
  image: string | null
  orderNumber: string
  deliveredAt: string | null
  deliveryType: string
  hasFile: boolean
}

export function AccountDeliveriesPage() {
  const { data, loading } = useAsync(() => api.get<{ items: DeliveredItem[] }>('/account/products'), [])

  return (
    <div>
      <header>
        <p className="eyebrow">Library</p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">Your deliveries</h1>
        <p className="mt-1.5 text-sm text-ink-muted">Everything delivered to your account, with its original order for reference.</p>
      </header>

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-20 w-full rounded-2xl" />
            ))}
          </div>
        ) : data && data.items.length > 0 ? (
          <ul className="space-y-3">
            {data.items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-4">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-alt">
                  {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <Link to={`/product/${item.slug}`} className="text-sm font-medium hover:underline">
                    {item.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {titleCase(item.deliveryType)} · Order {item.orderNumber} · {formatDate(item.deliveredAt)}
                  </p>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link to={`/account/orders/${item.orderNumber}`}>
                    <Download className="h-3.5 w-3.5" /> View delivery
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<PackageCheck className="h-5 w-5" />}
            title="No deliveries yet"
            description="Once an order is fulfilled, its delivery details and downloads appear here."
            action={
              <Button asChild>
                <Link to="/shop">Browse products</Link>
              </Button>
            }
          />
        )}
      </div>
    </div>
  )
}
