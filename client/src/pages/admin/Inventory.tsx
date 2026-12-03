import { useState } from 'react'
import { toast } from 'sonner'
import { Eye, EyeOff, KeyRound, Loader2, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { api, errorMessage, query } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Button } from '@/components/ui/button'
import { Badge, Pagination, Skeleton, Table, Td, Th } from '@/components/ui/data'
import { ConfirmDialog, Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/form'
import { Select } from '@/components/ui/select'
import { AdminPageHeader, StatCard } from '@/components/admin/AdminBits'
import { formatDate, titleCase } from '@/lib/utils'
import type { Pagination as PaginationType, Product } from '@/lib/types'

type InventoryRow = {
  id: string
  label: string | null
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'DISABLED'
  createdAt: string
  soldAt: string | null
  product: { id: string; name: string; slug: string }
  variant: { id: string; name: string; value: string } | null
  orderNumber: string | null
}

const statusTone = { AVAILABLE: 'success', RESERVED: 'warning', SOLD: 'neutral', DISABLED: 'outline' } as const

export function AdminInventoryPage() {
  const [productId, setProductId] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [importOpen, setImportOpen] = useState(false)
  const [revealed, setRevealed] = useState<Record<string, string>>({})
  const [pendingDelete, setPendingDelete] = useState<InventoryRow | null>(null)
  const [busy, setBusy] = useState(false)

  const products = useAsync(() => api.get<{ products: Product[]; pagination: PaginationType }>('/admin/products?perPage=50'), [])
  const { data, loading, reload } = useAsync(
    () => api.get<{ items: InventoryRow[]; summary: Record<string, number>; pagination: PaginationType }>(`/admin/inventory${query({ productId, status, page })}`),
    [productId, status, page],
  )

  const reveal = async (row: InventoryRow) => {
    if (revealed[row.id]) {
      setRevealed((current) => {
        const next = { ...current }
        delete next[row.id]
        return next
      })
      return
    }
    try {
      const data = await api.get<{ id: string; value: string }>(`/admin/inventory/${row.id}/reveal`)
      setRevealed((current) => ({ ...current, [row.id]: data.value }))
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  const setRowStatus = async (row: InventoryRow, next: 'AVAILABLE' | 'DISABLED') => {
    try {
      await api.patch(`/admin/inventory/${row.id}`, { status: next })
      toast.success(`Marked ${next.toLowerCase()}`)
      reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  const remove = async () => {
    if (!pendingDelete) return
    setBusy(true)
    try {
      await api.del(`/admin/inventory/${pendingDelete.id}`)
      toast.success('Inventory entry deleted')
      setPendingDelete(null)
      reload()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  const summary = data?.summary ?? {}

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Inventory"
        description="Encrypted keys and credentials. Values are only decrypted on request and every reveal is audited."
        actions={
          <Button size="sm" onClick={() => setImportOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Import keys
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Available" value={summary.AVAILABLE ?? 0} icon={<KeyRound className="h-4 w-4" />} tone="positive" />
        <StatCard label="Reserved" value={summary.RESERVED ?? 0} />
        <StatCard label="Sold" value={summary.SOLD ?? 0} />
        <StatCard label="Disabled" value={summary.DISABLED ?? 0} />
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3">
        <Select
          value={productId}
          onValueChange={(value) => {
            setProductId(value)
            setPage(1)
          }}
          options={[{ value: '', label: 'All products' }, ...(products.data?.products.map((product) => ({ value: product.id, label: product.name })) ?? [])]}
          className="h-10 w-64"
          aria-label="Filter by product"
        />
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value)
            setPage(1)
          }}
          options={[
            { value: '', label: 'All statuses' },
            { value: 'AVAILABLE', label: 'Available' },
            { value: 'RESERVED', label: 'Reserved' },
            { value: 'SOLD', label: 'Sold' },
            { value: 'DISABLED', label: 'Disabled' },
          ]}
          className="h-10 w-40"
          aria-label="Filter by status"
        />
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-ink-faint">
          <ShieldCheck className="h-3.5 w-3.5" /> AES-256-GCM at rest
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : data && data.items.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Entry</Th>
                <Th>Product</Th>
                <Th>Status</Th>
                <Th>Value</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((row) => (
                <tr key={row.id}>
                  <Td>
                    <p className="font-medium">{row.label ?? 'Untitled entry'}</p>
                    <p className="text-xs text-ink-faint">
                      {formatDate(row.createdAt)}
                      {row.orderNumber ? ` · ${row.orderNumber}` : ''}
                    </p>
                  </Td>
                  <Td className="max-w-[220px]">
                    <p className="truncate text-xs">{row.product.name}</p>
                    {row.variant ? <p className="text-xs text-ink-faint">{row.variant.name}: {row.variant.value}</p> : null}
                  </Td>
                  <Td>
                    <Badge tone={statusTone[row.status]}>{titleCase(row.status)}</Badge>
                  </Td>
                  <Td>
                    {row.status === 'SOLD' ? (
                      <span className="text-xs text-ink-faint">Available through the fulfilled order</span>
                    ) : revealed[row.id] ? (
                      <code className="block max-w-[260px] break-all rounded bg-surface-alt px-2 py-1 text-xs">{revealed[row.id]}</code>
                    ) : (
                      <span className="text-xs text-ink-faint">•••••••• encrypted</span>
                    )}
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      {row.status !== 'SOLD' && row.status !== 'RESERVED' ? (
                        <>
                          <Button variant="ghost" size="icon-sm" onClick={() => void reveal(row)} aria-label={revealed[row.id] ? 'Hide value' : 'Reveal value'}>
                            {revealed[row.id] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => void setRowStatus(row, row.status === 'AVAILABLE' ? 'DISABLED' : 'AVAILABLE')}
                            aria-label={row.status === 'AVAILABLE' ? 'Disable entry' : 'Enable entry'}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => setPendingDelete(row)} aria-label="Delete entry">
                            <Trash2 className="h-3.5 w-3.5 text-brand" />
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <p className="px-4 py-12 text-center text-sm text-ink-muted">No inventory entries for this filter.</p>
        )}
      </div>

      {data ? <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} /> : null}

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent title="Import inventory" description="One key or credential per line. Values are encrypted before they touch storage." className="max-w-lg">
          <ImportForm
            products={products.data?.products ?? []}
            onDone={() => {
              setImportOpen(false)
              reload()
            }}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(value) => !value && setPendingDelete(null)}
        title="Delete this inventory entry?"
        description="Sold inventory cannot be deleted. This action cannot be undone."
        confirmLabel="Delete entry"
        destructive
        loading={busy}
        onConfirm={() => void remove()}
      />
    </div>
  )
}

function ImportForm({ products, onDone }: { products: Product[]; onDone: () => void }) {
  const [productId, setProductId] = useState('')
  const [label, setLabel] = useState('')
  const [entries, setEntries] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <div className="space-y-3.5">
      <Field label="Product" htmlFor="inv-product" required>
        <Select
          value={productId}
          onValueChange={setProductId}
          options={products.map((product) => ({ value: product.id, label: product.name }))}
          placeholder="Choose a product"
        />
      </Field>
      <Field label="Label prefix" htmlFor="inv-label" hint="Optional — entries are numbered automatically.">
        <Input id="inv-label" value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Key" />
      </Field>
      <Field label="Entries" htmlFor="inv-entries" hint="One per line, duplicates are rejected." required>
        <Textarea
          id="inv-entries"
          rows={7}
          value={entries}
          onChange={(event) => setEntries(event.target.value)}
          placeholder={'XXXX-XXXX-XXXX\nYYYY-YYYY-YYYY'}
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button
          disabled={busy || !productId || !entries.trim()}
          onClick={async () => {
            setBusy(true)
            try {
              const list = entries
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean)
              const data = await api.post<{ imported: number }>('/admin/inventory/import', { productId, label, entries: list })
              toast.success(`${data.imported} entries imported`)
              onDone()
            } catch (error) {
              toast.error(errorMessage(error))
            } finally {
              setBusy(false)
            }
          }}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Import
        </Button>
      </div>
    </div>
  )
}
