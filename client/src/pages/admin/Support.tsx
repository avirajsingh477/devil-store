import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, LifeBuoy } from 'lucide-react'
import { api, query } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Badge, Skeleton, Table, Td, Th } from '@/components/ui/data'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import { TicketStatusBadge } from '@/components/common/StatusBadge'
import { cn, formatDate, titleCase, truncate } from '@/lib/utils'

type AdminTicketRow = {
  id: string
  ticketNumber: string
  subject: string
  status: string
  priority: string
  name: string
  email: string
  createdAt: string
  updatedAt: string
  messageCount: number
  customer: { id: string; name: string; email: string } | null
  order: { id: string; orderNumber: string } | null
  lastMessage: { body: string; authorRole: string; createdAt: string } | null
}

const STATUSES = ['OPEN', 'CUSTOMER_REPLY', 'PENDING', 'RESOLVED', 'CLOSED']

export function AdminSupportPage() {
  const [status, setStatus] = useState('')
  const { data, loading } = useAsync(() => api.get<{ tickets: AdminTicketRow[] }>(`/admin/tickets${query({ status })}`), [status])

  return (
    <div className="space-y-5">
      <AdminPageHeader title="Support inbox" description="Every customer conversation, with order context and reply history." />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3">
        {['', ...STATUSES].map((value) => (
          <button
            key={value || 'all'}
            type="button"
            onClick={() => setStatus(value)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-xs transition-colors',
              status === value ? 'border-brand bg-brand text-white' : 'border-line text-ink-muted hover:text-ink',
            )}
          >
            {value ? titleCase(value) : 'All tickets'}
          </button>
        ))}
        <div className="ml-auto">
          <Select
            value={status}
            onValueChange={setStatus}
            options={[{ value: '', label: 'All statuses' }, ...STATUSES.map((value) => ({ value, label: titleCase(value) }))]}
            className="h-9 w-40"
            aria-label="Filter tickets"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : data && data.tickets.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Ticket</Th>
                <Th>Customer</Th>
                <Th>Status</Th>
                <Th className="text-right">Messages</Th>
                <Th>Updated</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {data.tickets.map((ticket) => (
                <tr key={ticket.id}>
                  <Td>
                    <Link to={`/admin/support/${ticket.id}`} className="block max-w-[260px] truncate font-medium hover:underline">
                      {ticket.subject}
                    </Link>
                    <p className="text-xs text-ink-faint">
                      {ticket.ticketNumber}
                      {ticket.order ? ` · ${ticket.order.orderNumber}` : ''}
                    </p>
                  </Td>
                  <Td>
                    <p className="text-sm">{ticket.customer?.name ?? ticket.name}</p>
                    <p className="text-xs text-ink-faint">{ticket.customer?.email ?? ticket.email}</p>
                  </Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <TicketStatusBadge status={ticket.status} />
                      {ticket.priority === 'HIGH' ? <Badge tone="danger">High</Badge> : null}
                    </div>
                  </Td>
                  <Td className="text-right text-xs tabular-nums">{ticket.messageCount}</Td>
                  <Td className="text-xs text-ink-muted">
                    {formatDate(ticket.updatedAt)}
                    {ticket.lastMessage ? <p className="max-w-[200px] truncate text-xs text-ink-faint">{truncate(ticket.lastMessage.body, 60)}</p> : null}
                  </Td>
                  <Td className="text-right">
                    <Button asChild variant="ghost" size="icon-sm" aria-label="Open ticket">
                      <Link to={`/admin/support/${ticket.id}`}>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <p className="flex items-center justify-center gap-2 px-4 py-12 text-sm text-ink-muted">
            <LifeBuoy className="h-4 w-4" /> No tickets in this view.
          </p>
        )}
      </div>
    </div>
  )
}
