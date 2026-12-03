import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ArrowLeft, CheckCircle2, Download, Loader2, PackageCheck, Send, StickyNote } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Badge, EmptyState, Separator, Skeleton, Table, Td, Th } from '@/components/ui/data'
import { ConfirmDialog, Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Textarea } from '@/components/ui/form'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import { CopyButton } from '@/components/common/CopyButton'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/common/StatusBadge'
import { formatDate } from '@/lib/utils'
import type { Order, OrderItem } from '@/lib/types'

type AdminOrder = Order & {
  user?: { id: string; name: string; email: string } | null
  internalNote?: string | null
}

type InventoryOption = { id: string; label: string | null; status: string }

export function AdminOrderDetailPage() {
  const { id = '' } = useParams()
  const { money } = useStore()
  const { data, loading, error, reload } = useAsync(() => api.get<{ order: AdminOrder }>(`/admin/orders/${id}`), [id])
  const [actionBusy, setActionBusy] = useState('')
  const [confirmAction, setConfirmAction] = useState<{ action: string; label: string; destructive?: boolean } | null>(null)
  const [fulfilItem, setFulfilItem] = useState<OrderItem | null>(null)
  const [note, setNote] = useState('')
  const [noteBusy, setNoteBusy] = useState(false)

  useEffect(() => {
    if (data?.order) setNote(data.order.internalNote ?? '')
  }, [data?.order])

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <EmptyState
        title="Order not found"
        description={error ?? 'That order number does not exist.'}
        action={
          <Button asChild variant="outline">
            <Link to="/admin/orders">Back to orders</Link>
          </Button>
        }
      />
    )
  }

  const order = data.order
  const canConfirmPayment = order.paymentStatus === 'UNPAID'
  const canComplete = order.status === 'FULFILLED'
  const canCancel = ['PENDING_PAYMENT', 'PAID', 'PROCESSING', 'AWAITING_MANUAL_FULFILMENT'].includes(order.status)
  const canRefund = order.paymentStatus === 'PAID'

  const runAction = async (action: string) => {
    setActionBusy(action)
    try {
      await api.post(`/admin/orders/${order.orderNumber}/action`, { action, note: '' })
      toast.success('Order updated')
      setConfirmAction(null)
      reload()
    } catch (actionError) {
      toast.error(errorMessage(actionError))
    } finally {
      setActionBusy('')
    }
  }

  const saveNote = async () => {
    setNoteBusy(true)
    try {
      await api.patch(`/admin/orders/${order.orderNumber}/note`, { note })
      toast.success('Internal note saved')
    } catch (noteError) {
      toast.error(errorMessage(noteError))
    } finally {
      setNoteBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <Link to="/admin/orders" className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Orders
      </Link>

      <AdminPageHeader
        breadcrumb="Order"
        title={order.orderNumber}
        description={`Placed ${formatDate(order.createdAt, true)} · ${order.items.length} item${order.items.length === 1 ? '' : 's'}`}
        actions={
          <>
            {canConfirmPayment ? (
              <Button size="sm" onClick={() => void runAction('mark_paid')} disabled={actionBusy === 'mark_paid'}>
                {actionBusy === 'mark_paid' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                Confirm payment
              </Button>
            ) : null}
            {canComplete ? (
              <Button size="sm" variant="outline" onClick={() => void runAction('complete')} disabled={actionBusy === 'complete'}>
                Mark completed
              </Button>
            ) : null}
            {canRefund ? (
              <Button size="sm" variant="outline" onClick={() => setConfirmAction({ action: 'refund', label: 'Refund this order?', destructive: true })}>
                Refund
              </Button>
            ) : null}
            {canCancel ? (
              <Button size="sm" variant="ghost" className="text-brand" onClick={() => setConfirmAction({ action: 'cancel', label: 'Cancel this order?', destructive: true })}>
                Cancel
              </Button>
            ) : null}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <OrderStatusBadge status={order.status} />
        <PaymentStatusBadge status={order.paymentStatus} />
        {order.isGuest ? <Badge tone="outline">Guest checkout</Badge> : null}
        {order.isDemo ? <Badge tone="outline">Demo order</Badge> : null}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] xl:items-start">
        <div className="space-y-4">
          <section className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="font-display text-[15px] font-semibold">Items & fulfilment</h2>
              <span className="text-xs text-ink-faint">
                {order.items.filter((item) => item.fulfilled).length}/{order.items.length} delivered
              </span>
            </div>
            <Table>
              <thead>
                <tr>
                  <Th>Item</Th>
                  <Th className="text-right">Qty</Th>
                  <Th className="text-right">Total</Th>
                  <Th>Delivery</Th>
                  <Th className="text-right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <Td>
                      <p className="max-w-[240px] truncate font-medium">{item.name}</p>
                      <p className="text-xs text-ink-faint">
                        {item.variantLabel ?? 'Standard'}
                        {item.image ? '' : ''}
                      </p>
                    </Td>
                    <Td className="text-right tabular-nums">{item.quantity}</Td>
                    <Td className="text-right tabular-nums">{money(item.totalCents)}</Td>
                    <Td>
                      {item.fulfilled ? (
                        <div className="space-y-1">
                          <Badge tone="success">
                            <PackageCheck className="h-3 w-3" /> Delivered
                          </Badge>
                          {item.delivery?.payload ? (
                            <div className="flex items-center gap-1.5">
                              <code className="max-w-[140px] truncate rounded bg-surface-alt px-1.5 py-0.5 text-xs">{item.delivery.payload}</code>
                              <CopyButton value={item.delivery.payload} />
                            </div>
                          ) : null}
                          {item.delivery?.fileId ? (
                            <a href={`/api/deliveries/${item.delivery.fileId}/file`} className="inline-flex items-center gap-1 text-xs underline underline-offset-2">
                              <Download className="h-3 w-3" /> File
                            </a>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-xs text-ink-faint">Awaiting delivery</span>
                      )}
                    </Td>
                    <Td className="text-right">
                      {!item.fulfilled ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setFulfilItem(item)}
                          disabled={order.paymentStatus !== 'PAID'}
                          title={order.paymentStatus !== 'PAID' ? 'Confirm payment first' : undefined}
                        >
                          <Send className="h-3.5 w-3.5" /> Fulfil
                        </Button>
                      ) : null}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="border-t border-line px-4 py-3">
              <dl className="ml-auto max-w-xs space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Subtotal</dt>
                  <dd>{money(order.subtotalCents)}</dd>
                </div>
                {order.discountCents > 0 ? (
                  <div className="flex justify-between text-emerald-400">
                    <dt>Discount {order.couponCode ? `(${order.couponCode})` : ''}</dt>
                    <dd>−{money(order.discountCents)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-line pt-1.5">
                  <dt className="font-medium">Total</dt>
                  <dd className="font-display font-semibold">{money(order.totalCents)}</dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="flex items-center gap-1.5 font-display text-[15px] font-semibold">
              <StickyNote className="h-3.5 w-3.5 text-ink-muted" /> Internal note
            </h2>
            <p className="mt-1 text-xs text-ink-faint">Only visible to administrators.</p>
            <Textarea className="mt-2" rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Payment reference, delivery notes…" />
            <div className="mt-2 flex justify-end">
              <Button size="sm" variant="outline" onClick={() => void saveNote()} disabled={noteBusy}>
                {noteBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Save note
              </Button>
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">Customer</h2>
            <p className="mt-2 text-sm font-medium">{order.customerName}</p>
            <p className="text-xs text-ink-muted">{order.email}</p>
            {order.phone ? <p className="text-xs text-ink-muted">{order.phone}</p> : null}
            {order.company ? <p className="text-xs text-ink-muted">{order.company}</p> : null}
            {order.country ? <p className="text-xs text-ink-muted">{order.country}</p> : null}
            {order.user ? (
              <Link to={`/admin/customers/${order.user.id}`} className="mt-2 inline-block text-xs underline underline-offset-4">
                View customer profile
              </Link>
            ) : (
              <Badge tone="outline" className="mt-2">Guest order</Badge>
            )}
            {order.customerNote ? (
              <>
                <Separator className="my-3" />
                <p className="text-xs tracking-[0.01em] text-ink-faint">Customer note</p>
                <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-ink-muted">{order.customerNote}</p>
              </>
            ) : null}
          </section>

          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">Payment</h2>
            <dl className="mt-2 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Provider</dt>
                <dd>{order.paymentProvider}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Status</dt>
                <dd>{order.paymentStatus}</dd>
              </div>
              {order.paymentReference ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">Reference</dt>
                  <dd className="text-right">{order.paymentReference}</dd>
                </div>
              ) : null}
              {order.paidAt ? (
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Confirmed</dt>
                  <dd>{formatDate(order.paidAt, true)}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">Timeline</h2>
            <ol className="mt-2 space-y-2.5">
              {order.timeline.map((event) => (
                <li key={event.label} className="flex items-start gap-2.5 text-xs">
                  <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${event.at ? 'bg-brand' : 'bg-line-strong'}`} aria-hidden />
                  <div>
                    <p className={event.at ? 'text-ink' : 'text-ink-faint'}>{event.label}</p>
                    {event.at ? <p className="text-xs text-ink-faint">{formatDate(event.at, true)}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>

      <Dialog open={Boolean(fulfilItem)} onOpenChange={(open) => !open && setFulfilItem(null)}>
        <DialogContent
          title="Fulfil item"
          description={fulfilItem ? `Deliver “${fulfilItem.name}”. The customer is emailed if delivery succeeds.` : undefined}
          className="max-w-lg"
        >
          {fulfilItem ? (
            <FulfilForm
              orderNumber={order.orderNumber}
              item={fulfilItem}
              onDone={() => {
                setFulfilItem(null)
                reload()
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={confirmAction?.label ?? ''}
        description={
          confirmAction?.action === 'refund'
            ? 'The order is marked refunded. Delivery details already sent remain valid for the customer.'
            : 'The order is cancelled and will not be fulfilled.'
        }
        confirmLabel={confirmAction?.action === 'refund' ? 'Mark refunded' : 'Cancel order'}
        destructive
        loading={Boolean(actionBusy)}
        onConfirm={() => confirmAction && void runAction(confirmAction.action)}
      />
    </div>
  )
}

function FulfilForm({ orderNumber, item, onDone }: { orderNumber: string; item: OrderItem; onDone: () => void }) {
  const [payload, setPayload] = useState('')
  const [instructions, setInstructions] = useState('')
  const [inventoryItemId, setInventoryItemId] = useState('')
  const [sendEmail, setSendEmail] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const inventory = useAsync(
    () =>
      item.productId
        ? api.get<{ items: InventoryOption[] }>(`/admin/inventory?productId=${item.productId}&status=AVAILABLE`)
        : Promise.resolve({ items: [] }),
    [item.productId],
  )

  const submit = async () => {
    setError('')
    if (!payload.trim() && !inventoryItemId) {
      setError('Provide delivery details or choose an inventory entry.')
      return
    }
    setBusy(true)
    try {
      await api.post(`/admin/orders/${orderNumber}/items/${item.id}/fulfil`, {
        payload,
        instructions,
        inventoryItemId,
        sendEmail,
      })
      toast.success('Item delivered')
      onDone()
    } catch (fulfilError) {
      setError(errorMessage(fulfilError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3.5">
      {error ? <p className="rounded-lg bg-brand-soft px-3 py-2 text-sm text-brand">{error}</p> : null}

      {inventory.data && inventory.data.items.length > 0 ? (
        <Field label="Use an inventory entry" htmlFor="fulfil-inventory" hint="Encrypted value is attached and the entry is marked sold.">
          <Select
            value={inventoryItemId}
            onValueChange={setInventoryItemId}
            options={[{ value: '', label: 'None — type details below' }, ...inventory.data.items.map((entry) => ({ value: entry.id, label: entry.label ?? entry.id }))]}
          />
        </Field>
      ) : null}

      <Field label="Delivery details" htmlFor="fulfil-payload" hint="Key, credentials or activation instructions. Stored encrypted." required>
        <Textarea id="fulfil-payload" rows={4} value={payload} onChange={(event) => setPayload(event.target.value)} placeholder="XXXX-XXXX-XXXX" />
      </Field>
      <Field label="Instructions for the customer" htmlFor="fulfil-instructions">
        <Textarea id="fulfil-instructions" rows={3} value={instructions} onChange={(event) => setInstructions(event.target.value)} placeholder="Redeem in the app under Settings → Redeem." />
      </Field>
      <div className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
        <div>
          <p className="text-[13px] font-medium">Send delivery email</p>
          <p className="text-xs text-ink-faint">Falls back to the mail outbox in development.</p>
        </div>
        <Switch checked={sendEmail} onCheckedChange={setSendEmail} />
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" onClick={onDone} disabled={busy}>
          Cancel
        </Button>
        <Button onClick={() => void submit()} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Deliver item
        </Button>
      </div>
    </div>
  )
}
