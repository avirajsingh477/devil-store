import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Loader2, Pencil, Plus, Ticket, Trash2 } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Badge, Skeleton, Table, Td, Th } from '@/components/ui/data'
import { ConfirmDialog, Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/form'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import { formatDate } from '@/lib/utils'
import type { Coupon } from '@/lib/types'

const schema = z.object({
  code: z.string().trim().min(3, 'Enter a code').max(40),
  description: z.string().trim().max(200).optional(),
  type: z.enum(['PERCENT', 'FIXED']),
  value: z.string().refine((input) => Number.isFinite(Number(input)) && Number(input) >= 0, 'Enter a valid value'),
  minSubtotal: z.string().optional(),
  maxUses: z.string().optional(),
  expiresAt: z.string().optional(),
  isActive: z.boolean(),
})
type FormValues = z.infer<typeof schema>

export function AdminCouponsPage() {
  const { money } = useStore()
  const { data, loading, reload } = useAsync(() => api.get<{ coupons: Coupon[] }>('/admin/coupons'), [])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Coupon | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Coupon | null>(null)
  const [busy, setBusy] = useState(false)

  const remove = async () => {
    if (!pendingDelete) return
    setBusy(true)
    try {
      await api.del(`/admin/coupons/${pendingDelete.id}`)
      toast.success('Coupon deleted')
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
        title="Coupons"
        description="Percentage or fixed discounts. Usage limits and expiry are enforced at checkout."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null)
              setOpen(true)
            }}
          >
            <Plus className="h-3.5 w-3.5" /> New coupon
          </Button>
        }
      />

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : data && data.coupons.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Discount</Th>
                <Th className="text-right">Minimum</Th>
                <Th className="text-right">Used</Th>
                <Th>Expires</Th>
                <Th>State</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {data.coupons.map((coupon) => (
                <tr key={coupon.id}>
                  <Td>
                    <p className="text-sm font-medium tracking-[0.04em] tabular-nums">{coupon.code}</p>
                    <p className="max-w-[220px] truncate text-xs text-ink-faint">{coupon.description ?? '—'}</p>
                  </Td>
                  <Td className="text-sm">{coupon.type === 'PERCENT' ? `${coupon.value}%` : money(coupon.value)}</Td>
                  <Td className="text-right text-xs tabular-nums">{money(coupon.minSubtotalCents)}</Td>
                  <Td className="text-right text-xs tabular-nums">
                    {coupon.usedCount}
                    {coupon.maxUses ? ` / ${coupon.maxUses}` : ''}
                  </Td>
                  <Td className="text-xs text-ink-muted">{coupon.expiresAt ? formatDate(coupon.expiresAt) : 'No expiry'}</Td>
                  <Td>
                    <Badge tone={coupon.isActive ? 'success' : 'neutral'}>{coupon.isActive ? 'Active' : 'Inactive'}</Badge>
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => {
                          setEditing(coupon)
                          setOpen(true)
                        }}
                        aria-label="Edit coupon"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => setPendingDelete(coupon)} aria-label="Delete coupon">
                        <Trash2 className="h-3.5 w-3.5 text-brand" />
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <p className="flex items-center justify-center gap-2 px-4 py-12 text-sm text-ink-muted">
            <Ticket className="h-4 w-4" /> No coupons yet.
          </p>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? 'Edit coupon' : 'New coupon'} description="Codes are matched case-insensitively at checkout.">
          <CouponForm
            coupon={editing}
            onDone={() => {
              setOpen(false)
              reload()
            }}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(value) => !value && setPendingDelete(null)}
        title={`Delete ${pendingDelete?.code ?? 'coupon'}?`}
        description="Orders that already used this coupon keep their discount."
        confirmLabel="Delete coupon"
        destructive
        loading={busy}
        onConfirm={() => void remove()}
      />
    </div>
  )
}

function CouponForm({ coupon, onDone }: { coupon: Coupon | null; onDone: () => void }) {
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      code: coupon?.code ?? '',
      description: coupon?.description ?? '',
      type: coupon?.type ?? 'PERCENT',
      value: coupon ? String(coupon.type === 'PERCENT' ? coupon.value : coupon.value / 100) : '',
      minSubtotal: String((coupon?.minSubtotalCents ?? 0) / 100),
      maxUses: coupon?.maxUses ? String(coupon.maxUses) : '',
      expiresAt: coupon?.expiresAt ? coupon.expiresAt.slice(0, 10) : '',
      isActive: coupon?.isActive ?? true,
    },
  })

  const submit = handleSubmit(async (values) => {
    setServerError('')
    const numericValue = Number(values.value)
    const payload = {
      code: values.code.toUpperCase(),
      description: values.description,
      type: values.type,
      value: values.type === 'PERCENT' ? numericValue : Math.round(numericValue * 100),
      minSubtotalCents: Math.round(Number(values.minSubtotal || 0) * 100),
      maxUses: values.maxUses ? Number(values.maxUses) : null,
      expiresAt: values.expiresAt || '',
      isActive: values.isActive,
    }
    try {
      if (coupon) await api.patch(`/admin/coupons/${coupon.id}`, payload)
      else await api.post('/admin/coupons', payload)
      toast.success(coupon ? 'Coupon updated' : 'Coupon created')
      onDone()
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  return (
    <form onSubmit={submit} className="space-y-3.5" noValidate>
      {serverError ? <p className="rounded-lg bg-brand-soft px-3 py-2 text-sm text-brand">{serverError}</p> : null}
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="Code" htmlFor="coupon-code" error={errors.code?.message} required>
          <Input id="coupon-code" className="tracking-[0.04em] tabular-nums" {...register('code')} />
        </Field>
        <Field label="Type" htmlFor="coupon-type">
          <Select
            value={watch('type')}
            onValueChange={(value) => setValue('type', value as 'PERCENT' | 'FIXED')}
            options={[
              { value: 'PERCENT', label: 'Percentage' },
              { value: 'FIXED', label: 'Fixed amount' },
            ]}
          />
        </Field>
      </div>
      <Field label={watch('type') === 'PERCENT' ? 'Percentage off' : 'Amount off (INR)'} htmlFor="coupon-value" error={errors.value?.message} required>
        <Input id="coupon-value" inputMode="decimal" {...register('value')} />
      </Field>
      <Field label="Description" htmlFor="coupon-description" hint="Shown to customers when applied.">
        <Input id="coupon-description" {...register('description')} />
      </Field>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="Minimum subtotal (INR)" htmlFor="coupon-min">
          <Input id="coupon-min" inputMode="decimal" {...register('minSubtotal')} />
        </Field>
        <Field label="Max uses" htmlFor="coupon-max" hint="Leave blank for unlimited.">
          <Input id="coupon-max" inputMode="numeric" {...register('maxUses')} />
        </Field>
      </div>
      <Field label="Expires" htmlFor="coupon-expiry" hint="Leave blank to keep it active indefinitely.">
        <Input id="coupon-expiry" type="date" {...register('expiresAt')} />
      </Field>
      <div className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
        <span className="text-[13px] font-medium">Active</span>
        <Switch checked={watch('isActive')} onCheckedChange={(checked) => setValue('isActive', checked)} />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {coupon ? 'Save coupon' : 'Create coupon'}
        </Button>
      </div>
    </form>
  )
}
