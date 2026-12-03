import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { ChevronRight, Search, ShieldOff, ShieldCheck } from 'lucide-react'
import { api, errorMessage, query } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Badge, Pagination, Skeleton, Table, Td, Th } from '@/components/ui/data'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/form'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import { formatDate } from '@/lib/utils'
import type { Pagination as PaginationType } from '@/lib/types'

type CustomerRow = {
  id: string
  name: string
  email: string
  role: string
  status: 'ACTIVE' | 'SUSPENDED'
  emailVerified: boolean
  createdAt: string
  orderCount: number
  reviewCount: number
  ticketCount: number
  totalSpentCents: number
}

export function AdminCustomersPage() {
  const { money } = useStore()
  const [searchDraft, setSearchDraft] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pending, setPending] = useState<CustomerRow | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useAsync(
    () => api.get<{ customers: CustomerRow[]; pagination: PaginationType }>(`/admin/customers${query({ search, page })}`),
    [search, page],
  )

  const act = async () => {
    if (!pending) return
    const action = pending.status === 'ACTIVE' ? 'suspend' : 'activate'
    setBusy(true)
    try {
      await api.post(`/admin/customers/${pending.id}/action`, { action, reason })
      toast.success(action === 'suspend' ? 'Customer suspended' : 'Customer reactivated')
      setPending(null)
      setReason('')
      reload()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader title="Customers" description="Accounts, spend and access control. Suspending revokes active sessions." />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3">
        <form
          className="flex flex-1 items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            setSearch(searchDraft.trim())
            setPage(1)
          }}
        >
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder="Search name or email…" className="pl-9" />
          </div>
          <Button type="submit" variant="subtle" size="sm">
            Search
          </Button>
        </form>
        <span className="ml-auto text-xs text-ink-faint">{data?.pagination.total ?? 0} customers</span>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : data && data.customers.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Customer</Th>
                <Th className="text-right">Orders</Th>
                <Th className="text-right">Spent</Th>
                <Th>Status</Th>
                <Th>Joined</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {data.customers.map((customer) => (
                <tr key={customer.id}>
                  <Td>
                    <Link to={`/admin/customers/${customer.id}`} className="block font-medium hover:underline">
                      {customer.name}
                    </Link>
                    <p className="text-xs text-ink-faint">{customer.email}</p>
                  </Td>
                  <Td className="text-right text-sm tabular-nums">{customer.orderCount}</Td>
                  <Td className="text-right text-sm tabular-nums">{money(customer.totalSpentCents)}</Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={customer.status === 'ACTIVE' ? 'success' : 'danger'}>{customer.status === 'ACTIVE' ? 'Active' : 'Suspended'}</Badge>
                      {['MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER'].includes(customer.role) ? <Badge tone="info">Admin</Badge> : null}
                    </div>
                  </Td>
                  <Td className="text-xs text-ink-muted">{formatDate(customer.createdAt)}</Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      <Button asChild variant="ghost" size="icon-sm" aria-label="Open customer">
                        <Link to={`/admin/customers/${customer.id}`}>
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </Button>
                      {['MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER'].includes(customer.role) ? null : (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setPending(customer)}
                          aria-label={customer.status === 'ACTIVE' ? 'Suspend customer' : 'Reactivate customer'}
                        >
                          {customer.status === 'ACTIVE' ? <ShieldOff className="h-3.5 w-3.5 text-brand" /> : <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />}
                        </Button>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <p className="px-4 py-12 text-center text-sm text-ink-muted">No customers found.</p>
        )}
      </div>

      {data ? <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} /> : null}

      <Dialog open={Boolean(pending)} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent
          title={pending?.status === 'ACTIVE' ? `Suspend ${pending?.name}?` : `Reactivate ${pending?.name}?`}
          description={
            pending?.status === 'ACTIVE'
              ? 'Suspending signs the customer out everywhere and blocks sign-in until reactivated.'
              : 'The customer will be able to sign in again immediately.'
          }
        >
          {pending?.status === 'ACTIVE' ? (
            <Field label="Reason" htmlFor="suspend-reason" hint="Stored on the account and shown in the audit log.">
              <Textarea id="suspend-reason" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
            </Field>
          ) : null}
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPending(null)} disabled={busy}>
              Cancel
            </Button>
            <Button variant={pending?.status === 'ACTIVE' ? 'danger' : 'default'} onClick={() => void act()} disabled={busy}>
              {busy ? 'Working…' : pending?.status === 'ACTIVE' ? 'Suspend customer' : 'Reactivate'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
