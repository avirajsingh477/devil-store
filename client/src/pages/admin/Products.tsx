import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Eye, EyeOff, PackagePlus, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { api, errorMessage, query } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Badge, Pagination, Skeleton, Table, Td, Th } from '@/components/ui/data'
import { ConfirmDialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/form'
import { Select } from '@/components/ui/select'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import { formatDate, titleCase } from '@/lib/utils'
import type { Pagination as PaginationType, Product } from '@/lib/types'

const statusOptions = [
  { value: '', label: 'All statuses' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ARCHIVED', label: 'Archived' },
]

const statusTone = { PUBLISHED: 'success', DRAFT: 'warning', ARCHIVED: 'neutral' } as const

export function AdminProductsPage() {
  const { money } = useStore()
  const [params, setParams] = useSearchParams()
  const [searchDraft, setSearchDraft] = useState(params.get('search') ?? '')
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null)
  const [busy, setBusy] = useState(false)
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)
  const status = params.get('status') ?? ''
  const search = params.get('search') ?? ''

  const { data, loading, reload } = useAsync(
    () => api.get<{ products: Product[]; pagination: PaginationType }>(`/admin/products${query({ page, status, search })}`),
    [page, status, search],
  )

  const setParam = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }

  const toggleStatus = async (product: Product) => {
    const next = product.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'
    try {
      await api.post(`/admin/products/${product.id}/status`, { status: next })
      toast.success(next === 'PUBLISHED' ? 'Product published' : 'Product unpublished')
      reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  const remove = async () => {
    if (!pendingDelete) return
    setBusy(true)
    try {
      await api.del(`/admin/products/${pendingDelete.id}`)
      toast.success('Product deleted')
      setPendingDelete(null)
      reload()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Products"
        description="Create, publish and price every item in the catalogue."
        actions={
          <Button asChild size="sm">
            <Link to="/admin/products/new">
              <Plus className="h-3.5 w-3.5" /> New product
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3">
        <form
          className="flex flex-1 items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            setParam({ search: searchDraft.trim() })
          }}
        >
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder="Search name, SKU or slug…" className="pl-9" />
          </div>
          <Button type="submit" variant="subtle" size="sm">
            Search
          </Button>
        </form>
        <Select value={status} onValueChange={(value) => setParam({ status: value })} options={statusOptions} className="h-10 w-44" aria-label="Filter by status" />
        <span className="ml-auto text-xs text-ink-faint">{data?.pagination.total ?? 0} products</span>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : data && data.products.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Category</Th>
                <Th className="text-right">Price</Th>
                <Th className="text-right">Stock</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {data.products.map((product) => (
                <tr key={product.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-line bg-surface-alt">
                        {product.images[0] ? <img src={product.images[0].url} alt="" className="h-full w-full object-cover" /> : null}
                      </div>
                      <div className="min-w-0">
                        <Link to={`/admin/products/${product.id}`} className="block max-w-[220px] truncate font-medium hover:underline">
                          {product.name}
                        </Link>
                        <p className="text-xs text-ink-faint">
                          {product.sku ?? 'No SKU'} · updated {formatDate(product.updatedAt)}
                        </p>
                      </div>
                    </div>
                  </Td>
                  <Td className="text-xs text-ink-muted">{product.category.name}</Td>
                  <Td className="text-right text-sm tabular-nums">{money(product.priceCents)}</Td>
                  <Td className="text-right text-xs tabular-nums">
                    {product.stockUnlimited ? '∞' : product.availableStock ?? product.stockQty ?? 0}
                    {product.usesInventory ? <span className="ml-1 text-xs text-ink-faint">keys</span> : null}
                  </Td>
                  <Td>
                    <Badge tone={statusTone[product.status ?? 'DRAFT']}>{titleCase(product.status ?? 'DRAFT')}</Badge>
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => void toggleStatus(product)}
                        aria-label={product.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                        title={product.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                      >
                        {product.status === 'PUBLISHED' ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </Button>
                      <Button asChild variant="ghost" size="icon-sm" aria-label="Edit product">
                        <Link to={`/admin/products/${product.id}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => setPendingDelete(product)} aria-label="Delete product">
                        <Trash2 className="h-3.5 w-3.5 text-brand" />
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : search || status ? (
          <div className="px-4 py-12 text-center text-sm text-ink-muted">
            <p>No products match this filter.</p>
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="px-4 py-12 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface-alt text-ink-muted">
              <PackagePlus className="h-5 w-5" aria-hidden />
            </span>
            <p className="mt-3 text-sm font-medium text-ink">No products available yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-ink-muted">
              Publish your first product to start selling. You can create its category first if you need one.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button asChild size="sm">
                <Link to="/admin/products/new">
                  <Plus className="h-3.5 w-3.5" /> Add product
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/admin/categories">Create category</Link>
              </Button>
            </div>
          </div>
        )}
      </div>

      {data ? <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={(next) => setParam({ page: String(next) })} /> : null}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={`Delete ${pendingDelete?.name ?? 'product'}?`}
        description="Products that appear in orders cannot be deleted — archive them instead so order history stays intact."
        confirmLabel="Delete product"
        destructive
        loading={busy}
        onConfirm={() => void remove()}
      />
    </div>
  )
}
