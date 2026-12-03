import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { LifeBuoy, Loader2, Plus } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useAuth } from '@/providers/auth'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { EmptyState, Skeleton } from '@/components/ui/data'
import { Field, FormError, Input, Textarea } from '@/components/ui/form'
import { TicketStatusBadge } from '@/components/common/StatusBadge'
import { formatDate, truncate } from '@/lib/utils'
import type { SupportTicket } from '@/lib/types'

const ticketSchema = z.object({
  subject: z.string().trim().min(4, 'Add a short subject').max(140),
  message: z.string().trim().min(20, 'Describe the issue in at least 20 characters').max(4000),
  orderNumber: z.string().trim().max(40).optional(),
})
type TicketForm = z.infer<typeof ticketSchema>

export function AccountSupportPage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const [open, setOpen] = useState(false)
  const { data, loading, reload } = useAsync(() => api.get<{ tickets: SupportTicket[] }>('/support/tickets'), [])

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Support</p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">Support tickets</h1>
          <p className="mt-1.5 text-sm text-ink-muted">Every conversation with our team, kept with your account.</p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> New ticket
        </Button>
      </header>

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-20 w-full rounded-2xl" />
            ))}
          </div>
        ) : data && data.tickets.length > 0 ? (
          <ul className="space-y-3">
            {data.tickets.map((ticket) => (
              <li key={ticket.id}>
                <Link to={`/account/support/${ticket.ticketNumber}`} className="block rounded-2xl border border-line bg-surface p-4 transition-all hover:border-line-strong hover:shadow-panel">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-[15px] font-semibold">{ticket.subject}</p>
                      <TicketStatusBadge status={ticket.status} />
                    </div>
                    <span className="text-xs text-ink-faint">{ticket.ticketNumber}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    Updated {formatDate(ticket.updatedAt ?? ticket.createdAt, true)}
                    {ticket.orderNumber ? ` · Order ${ticket.orderNumber}` : ''}
                    {typeof ticket.messageCount === 'number' ? ` · ${ticket.messageCount} message${ticket.messageCount === 1 ? '' : 's'}` : ''}
                  </p>
                  {ticket.lastMessage ? <p className="mt-1.5 text-xs text-ink-muted">{truncate(ticket.lastMessage.body, 140)}</p> : null}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<LifeBuoy className="h-5 w-5" />}
            title="No tickets yet"
            description="Open a ticket and our team will reply by email and here on your account."
            action={
              <Button onClick={() => setOpen(true)}>Open a ticket</Button>
            }
          />
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="New support ticket" description="We reply by email and in your account. Include your order number when relevant.">
          {user ? (
            <NewTicketForm
              defaultEmail={user.email}
              defaultName={user.name}
              defaultOrder={params.get('order') ?? ''}
              onDone={() => {
                setOpen(false)
                reload()
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function NewTicketForm({
  defaultName,
  defaultEmail,
  defaultOrder,
  onDone,
}: {
  defaultName: string
  defaultEmail: string
  defaultOrder: string
  onDone: () => void
}) {
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TicketForm>({
    resolver: zodResolver(ticketSchema),
    defaultValues: { subject: '', message: '', orderNumber: defaultOrder },
  })

  const submit = handleSubmit(async (values) => {
    setServerError('')
    try {
      const data = await api.post<{ message?: string; ticket: SupportTicket }>('/support/tickets', {
        ...values,
        name: defaultName,
        email: defaultEmail,
      })
      toast.success(data.message ?? 'Ticket created')
      onDone()
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {serverError ? <FormError>{serverError}</FormError> : null}
      <Field label="Subject" htmlFor="ticket-subject" error={errors.subject?.message} required>
        <Input id="ticket-subject" placeholder="Order delivery question" invalid={Boolean(errors.subject)} {...register('subject')} />
      </Field>
      <Field label="Order number" htmlFor="ticket-order" hint="Optional — helps us find your order.">
        <Input id="ticket-order" placeholder="DS-…" {...register('orderNumber')} />
      </Field>
      <Field label="Message" htmlFor="ticket-message" error={errors.message?.message} required>
        <Textarea id="ticket-message" rows={5} placeholder="What happened? Include any relevant details." invalid={Boolean(errors.message)} {...register('message')} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Create ticket
        </Button>
      </div>
    </form>
  )
}
