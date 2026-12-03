import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { EmptyState, Skeleton, Table, Td, Th } from '@/components/ui/data'
import { formatDate } from '@/lib/utils'
import { CopyButton } from '@/components/common/CopyButton'
import { Badge } from '@/components/ui/data'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import { useAsync } from '@/hooks/useAsync'

type LicenseKey = {
  id: string
  name: string
  slug: string
  orderNumber: string
  productName: string
  purchaseDate: string
  key: string
  deliveredAt: string | null
}

export function AccountLicenseKeysPage() {
  const { data, loading, reload } = useAsync(
    function () { return api.get<{ keys: LicenseKey[] }>('/account/license-keys') },
    []
  )

  const keys = data?.keys ?? []

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="My License Keys"
        description="All license keys from your purchases. Click to reveal and copy."
      />

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map(function (_, index) {
              return <Skeleton key={index} className="h-20 w-full rounded-2xl" />
            })}
          </div>
        ) : keys.length === 0 ? (
          <EmptyState
            icon={<Badge tone="outline">No keys yet</Badge>}
            title="No license keys found"
            description="Once you purchase a product with a license key, it will appear here. Keys are delivered automatically after payment is confirmed."
            action={<Button asChild><a href="/shop">Browse products</a></Button>}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Key</Th>
                <Th>Order</Th>
                <Th>Purchased</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {keys.map(function (key) {
                return (
                  <tr key={key.id} className="border-b last:border-0">
                    <Td className="font-medium">
                      <a href={'/product/' + key.slug} className="text-sm hover:underline">
                        {key.name}
                      </a>
                    </Td>
                    <Td>
                      <CopyButton value={key.key} label="Copy key" />
                    </Td>
                    <Td>
                      <Badge tone="outline">{key.orderNumber}</Badge>
                    </Td>
                    <Td className="text-xs text-ink-muted">{formatDate(key.purchaseDate)}</Td>
                    <Td className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={function () { window.open('/account/order/' + key.orderNumber, '_blank') }}
                      >
                        View Order
                      </Button>
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </div>

      {loading && <Button onClick={reload}>Refresh</Button>}
    </div>
  )
}