import { useState } from 'react'
import { api, query } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Skeleton, Table, Td, Th, Pagination } from '@/components/ui/data'
import { Input } from '@/components/ui/form'
import { Button } from '@/components/ui/button'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import { formatDate } from '@/lib/utils'
import type { AuditEntry, Pagination as PaginationType } from '@/lib/types'

export function AdminAuditPage() {
  const [entityDraft, setEntityDraft] = useState('')
  const [entityType, setEntityType] = useState('')
  const [page, setPage] = useState(1)
  const { data, loading } = useAsync(
    () => api.get<{ entries: AuditEntry[]; pagination: PaginationType }>(`/admin/audit${query({ page, entityType })}`),
    [page, entityType],
  )

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Audit log"
        description="A record of administrative actions: product, order, customer and settings changes."
        actions={
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              setEntityType(entityDraft.trim())
              setPage(1)
            }}
          >
            <Input
              value={entityDraft}
              onChange={(event) => setEntityDraft(event.target.value)}
              placeholder="Filter by entity (Product, Order…)"
              className="h-9 w-56"
            />
            <Button type="submit" variant="outline" size="sm">
              Filter
            </Button>
          </form>
        }
      />

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : data && data.entries.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Action</Th>
                <Th>Actor</Th>
                <Th>Entity</Th>
                <Th>Details</Th>
                <Th className="text-right">When</Th>
              </tr>
            </thead>
            <tbody>
              {data.entries.map((entry) => (
                <tr key={entry.id}>
                  <Td>
                    <span className="text-xs font-medium tracking-[0.02em]">{entry.action}</span>
                  </Td>
                  <Td>
                    <p className="text-xs">{entry.actor.name}</p>
                    <p className="text-xs text-ink-faint">{entry.actor.email ?? entry.ip ?? '—'}</p>
                  </Td>
                  <Td className="text-xs text-ink-muted">
                    {entry.entityType}
                    {entry.entityId ? <p className="max-w-[160px] truncate text-xs text-ink-faint">{entry.entityId}</p> : null}
                  </Td>
                  <Td>
                    <code className="block max-w-[320px] truncate rounded bg-surface-alt px-1.5 py-0.5 text-xs text-ink-muted">
                      {entry.metadata ? JSON.stringify(entry.metadata) : '—'}
                    </code>
                  </Td>
                  <Td className="text-right text-xs text-ink-muted">{formatDate(entry.createdAt, true)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <p className="px-4 py-12 text-center text-sm text-ink-muted">No audit entries for this filter.</p>
        )}
      </div>

      {data ? <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} /> : null}
    </div>
  )
}
