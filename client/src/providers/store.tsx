import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import { api } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { formatCents } from '@/lib/utils'
import type { StoreSettings } from '@/lib/types'

const FALLBACK: StoreSettings = {
  storeName: 'DEVIL STORE',
  tagline: 'Your Digital World. Upgraded.',
  logoUrl: null,
  faviconUrl: null,
  announcement: null,
  announcementEnabled: false,
  announcementLink: null,
  supportEmail: 'support@devilstore.example',
  footerNote: null,
  currency: 'INR',
  currencySymbol: '₹',
  socials: {},
  policies: {},
  guestCheckout: true,
  maintenanceMode: false,
  homepage: {},
}

type StoreValue = {
  settings: StoreSettings
  loading: boolean
  money: (cents: number, currency?: string) => string
  reload: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const { data, loading, reload } = useAsync(() => api.get<{ settings: StoreSettings }>('/settings'), [])
  const settings = data?.settings ?? FALLBACK

  const money = useCallback(
    (cents: number, currency?: string) => formatCents(cents, settings.currencySymbol, currency ?? settings.currency),
    [settings.currency, settings.currencySymbol],
  )

  const value = useMemo<StoreValue>(() => ({ settings, loading, money, reload }), [settings, loading, money, reload])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used inside StoreProvider')
  return context
}
