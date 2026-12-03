import { PackageSearch } from 'lucide-react'
import { Skeleton, EmptyState } from '@/components/ui/data'
import { Stagger, StaggerItem } from '@/components/motion/Stagger'
import { ProductCard } from './ProductCard'
import type { Product } from '@/lib/types'

export function ProductGrid({
  products,
  loading = false,
  skeletonCount = 8,
  emptyTitle = 'Nothing here yet',
  emptyDescription,
}: {
  products: Product[]
  loading?: boolean
  skeletonCount?: number
  emptyTitle?: string
  emptyDescription?: string
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <div key={index}>
            <Skeleton className="aspect-square w-full rounded-2xl" />
            <Skeleton className="mt-4 h-3 w-16" />
            <Skeleton className="mt-2 h-4 w-4/5" />
            <Skeleton className="mt-3 h-4 w-20" />
          </div>
        ))}
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <EmptyState
        icon={<PackageSearch className="h-5 w-5" />}
        title={emptyTitle}
        description={emptyDescription}
      />
    )
  }

  return (
    <Stagger className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <StaggerItem key={product.id}>
          <ProductCard product={product} />
        </StaggerItem>
      ))}
    </Stagger>
  )
}
