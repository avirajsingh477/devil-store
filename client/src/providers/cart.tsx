import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { api, errorMessage } from '@/lib/api'
import { useAuth } from './auth'
import type { CartQuote } from '@/lib/types'

type CartValue = {
  cart: CartQuote | null
  loading: boolean
  open: boolean
  setOpen: (open: boolean) => void
  count: number
  add: (productId: string, quantity?: number, variantId?: string | null) => Promise<boolean>
  updateItem: (itemId: string, quantity: number) => Promise<void>
  removeItem: (itemId: string) => Promise<void>
  applyCoupon: (code: string) => Promise<boolean>
  removeCoupon: () => Promise<void>
  refresh: () => Promise<void>
}

const CartContext = createContext<CartValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [cart, setCart] = useState<CartQuote | null>(null)
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const data = await api.get<{ cart: CartQuote }>('/cart')
      setCart(data.cart)
    } catch {
      setCart(null)
    } finally {
      setLoading(false)
    }
  }, [])

  // Signing in merges the guest cart server-side, so refetch after the session changes.
  useEffect(() => {
    setLoading(true)
    void refresh()
  }, [refresh, user?.id])

  const value = useMemo<CartValue>(
    () => ({
      cart,
      loading,
      open,
      setOpen,
      count: cart?.itemCount ?? 0,
      add: async (productId, quantity = 1, variantId = null) => {
        try {
          const data = await api.post<{ cart: CartQuote }>('/cart/items', { productId, quantity, variantId })
          setCart(data.cart)
          toast.success('Added to your cart')
          setOpen(true)
          return true
        } catch (error) {
          toast.error(errorMessage(error))
          return false
        }
      },
      updateItem: async (itemId, quantity) => {
        try {
          const data = await api.patch<{ cart: CartQuote }>(`/cart/items/${itemId}`, { quantity })
          setCart(data.cart)
        } catch (error) {
          toast.error(errorMessage(error))
        }
      },
      removeItem: async (itemId) => {
        try {
          const data = await api.del<{ cart: CartQuote }>(`/cart/items/${itemId}`)
          setCart(data.cart)
          toast.success('Removed from cart')
        } catch (error) {
          toast.error(errorMessage(error))
        }
      },
      applyCoupon: async (code) => {
        try {
          const data = await api.post<{ cart: CartQuote }>('/cart/coupon', { code })
          setCart(data.cart)
          toast.success('Coupon applied')
          return true
        } catch (error) {
          toast.error(errorMessage(error))
          return false
        }
      },
      removeCoupon: async () => {
        try {
          const data = await api.del<{ cart: CartQuote }>('/cart/coupon')
          setCart(data.cart)
        } catch (error) {
          toast.error(errorMessage(error))
        }
      },
      refresh,
    }),
    [cart, loading, open, refresh],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
