import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Button } from '@/components/ui/button'
import { EmptyState, Skeleton } from '@/components/ui/data'
import { Textarea } from '@/components/ui/form'
import { TicketStatusBadge } from '@/components/common/StatusBadge'
import { cn, formatDate } from '@/lib/utils'
import type { SupportTicket } from '@/lib/types'

export function AccountTicketDetailPage() {
  const { ticketNumber = '' } = useParams()
  const { data, loading, error, reload } = useAsync(() => api.get<{ ticket: SupportTicket }>(`/support/tickets/${ticketNumber}`), [ticketNumber])
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <EmptyState
        title="Ticket not found"
        description={error ?? 'This ticket is not available on your account.'}
        action={
          <Button asChild variant="outline">
            <Link to="/account/support">Back to tickets</Link>
          </Button>
        }
      />
    )
  }

  const ticket = data.ticket
  const closed = ticket.status === 'CLOSED'

  const send = async () => {
    if (reply.trim().length < 2) {
      toast.error('Write a message first')
      return
    }
    setSending(true)
    try {
      await api.post(`/support/tickets/${ticket.ticketNumber}/messages`, { body: reply.trim() })
      setReply('')
      reload()
      toast.success('Reply sent')
    } catch (sendError) {
      toast.error(errorMessage(sendError))
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <Link to="/account/support" className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> All tickets
      </Link>

      <header className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight">{ticket.subject}</h1>
          <p className="mt-1 text-xs text-ink-muted">
            {ticket.ticketNumber} · opened {formatDate(ticket.createdAt, true)}
            {ticket.orderNumber ? ` · order ${ticket.orderNumber}` : ''}
          </p>
        </div>
        <TicketStatusBadge status={ticket.status} />
      </header>

      <div className="mt-5 space-y-3">
        {(ticket.messages ?? []).map((message) => (
          <div
            key={message.id}
            className={cn(
              'max-w-[92%] rounded-2xl border p-4',
              message.authorRole === 'CUSTOMER' ? 'ml-auto border-line bg-surface' : 'border-line bg-surface-alt',
            )}
          >
            <div className="flex items-center justify-between gap-3 text-xs text-ink-faint">
              <span className="font-medium text-ink-muted">
                {message.authorRole === 'ADMIN' ? 'Support team' : message.authorName}
              </span>
              <span>{formatDate(message.createdAt, true)}</span>
            </div>
            <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{message.body}</p>
          </div>
        ))}
      </div>

      {closed ? (
        <p className="mt-5 rounded-xl border border-line bg-surface-alt p-4 text-sm text-ink-muted">
          This ticket is closed. Open a new ticket if you still need help.
        </p>
      ) : (
        <div className="mt-5 rounded-2xl border border-line bg-surface p-4">
          <label htmlFor="ticket-reply" className="text-[13px] font-medium text-ink">
            Reply to support
          </label>
          <Textarea
            id="ticket-reply"
            rows={4}
            className="mt-2"
            value={reply}
            onChange={(event) => setReply(event.target.value)}
            placeholder="Add more details or answer the team…"
          />
          <div className="mt-3 flex justify-end">
            <Button onClick={() => void send()} disabled={sending}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send reply
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
