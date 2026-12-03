import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ArrowLeft, ExternalLink, Loader2, Send } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Badge, EmptyState, Separator, Skeleton } from '@/components/ui/data'
import { Textarea } from '@/components/ui/form'
import { Select } from '@/components/ui/select'
import { TicketStatusBadge } from '@/components/common/StatusBadge'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import { cn, formatDate, titleCase } from '@/lib/utils'

type AdminTicket = {
  id: string
  ticketNumber: string
  subject: string
  status: string
  priority: string
  name: string
  email: string
  createdAt: string
  messages: { id: string; body: string; authorName: string; authorRole: 'CUSTOMER' | 'ADMIN' | 'SYSTEM'; createdAt: string }[]
  user: { id: string; name: string; email: string; createdAt: string } | null
  order: { id: string; orderNumber: string; status: string; totalCents: number } | null
}

const STATUSES = ['OPEN', 'PENDING', 'CUSTOMER_REPLY', 'RESOLVED', 'CLOSED']

export function AdminTicketDetailPage() {
  const { id = '' } = useParams()
  const { money } = useStore()
  const { data, loading, error, reload } = useAsync(() => api.get<{ ticket: AdminTicket }>(`/admin/tickets/${id}`), [id])
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)
  const [statusBusy, setStatusBusy] = useState(false)

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <EmptyState
        title="Ticket not found"
        description={error ?? 'That ticket is not available.'}
        action={
          <Button asChild variant="outline">
            <Link to="/admin/support">Back to inbox</Link>
          </Button>
        }
      />
    )
  }

  const ticket = data.ticket

  const send = async () => {
    if (reply.trim().length < 2) {
      toast.error('Write a reply first')
      return
    }
    setSending(true)
    try {
      await api.post(`/admin/tickets/${ticket.id}/messages`, { body: reply.trim() })
      setReply('')
      toast.success('Reply sent')
      reload()
    } catch (sendError) {
      toast.error(errorMessage(sendError))
    } finally {
      setSending(false)
    }
  }

  const setStatus = async (next: string) => {
    setStatusBusy(true)
    try {
      await api.patch(`/admin/tickets/${ticket.id}`, { status: next })
      toast.success(`Ticket marked ${next.toLowerCase()}`)
      reload()
    } catch (statusError) {
      toast.error(errorMessage(statusError))
    } finally {
      setStatusBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <Link to="/admin/support" className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Support inbox
      </Link>

      <AdminPageHeader
        breadcrumb={ticket.ticketNumber}
        title={ticket.subject}
        description={`Opened ${formatDate(ticket.createdAt, true)} by ${ticket.user?.name ?? ticket.name}`}
        actions={
          <>
            {ticket.status !== 'RESOLVED' ? (
              <Button size="sm" variant="outline" onClick={() => void setStatus('RESOLVED')} disabled={statusBusy}>
                Mark resolved
              </Button>
            ) : null}
            <div className="w-40">
              <Select
                value={ticket.status}
                onValueChange={(value) => void setStatus(value)}
                options={STATUSES.map((status) => ({ value: status, label: titleCase(status) }))}
                aria-label="Ticket status"
              />
            </div>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <TicketStatusBadge status={ticket.status} />
        {ticket.priority === 'HIGH' ? <Badge tone="danger">High priority</Badge> : null}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] xl:items-start">
        <section className="rounded-xl border border-line bg-surface p-4">
          <div className="space-y-3">
            {ticket.messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'max-w-[92%] rounded-xl border p-3.5',
                  message.authorRole === 'ADMIN' ? 'ml-auto border-brand/15 bg-surface-alt' : 'border-line',
                )}
              >
                <div className="flex items-center justify-between gap-3 text-xs text-ink-faint">
                  <span className="font-medium text-ink-muted">{message.authorRole === 'ADMIN' ? 'Support team' : message.authorName}</span>
                  <span>{formatDate(message.createdAt, true)}</span>
                </div>
                <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{message.body}</p>
              </div>
            ))}
          </div>

          <Separator className="my-4" />

          <Textarea
            rows={4}
            value={reply}
            onChange={(event) => setReply(event.target.value)}
            placeholder={ticket.status === 'CLOSED' ? 'This ticket is closed — reopen it to reply.' : 'Reply to the customer…'}
            disabled={ticket.status === 'CLOSED'}
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-xs text-ink-faint">Replies are emailed to {ticket.email} and appear in the customer's account.</p>
            <Button onClick={() => void send()} disabled={sending || ticket.status === 'CLOSED'}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send reply
            </Button>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="font-display text-[15px] font-semibold">Customer</h2>
            <p className="mt-2 text-sm font-medium">{ticket.user?.name ?? ticket.name}</p>
            <p className="text-xs text-ink-muted">{ticket.user?.email ?? ticket.email}</p>
            {ticket.user ? (
              <Link to={`/admin/customers/${ticket.user.id}`} className="mt-2 inline-flex items-center gap-1 text-xs underline underline-offset-4">
                Open customer <ExternalLink className="h-3 w-3" />
              </Link>
            ) : (
              <Badge tone="outline" className="mt-2">Guest ticket</Badge>
            )}
          </section>

          {ticket.order ? (
            <section className="rounded-xl border border-line bg-surface p-4">
              <h2 className="font-display text-[15px] font-semibold">Related order</h2>
              <Link to={`/admin/orders/${ticket.order.orderNumber}`} className="mt-2 block text-sm font-medium hover:underline">
                {ticket.order.orderNumber}
              </Link>
              <p className="text-xs text-ink-muted">
                {titleCase(ticket.order.status)} · {money(ticket.order.totalCents)}
              </p>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  )
}
