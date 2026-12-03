import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiError } from '@/lib/api'
import type { User } from '@/lib/types'

type SignUpInput = { name: string; email: string; password: string; confirmPassword: string }

type AuthValue = {
  user: User | null
  loading: boolean
  signIn: (email: string, password: string, isAdminLogin?: boolean) => Promise<User>
  signUp: (input: SignUpInput) => Promise<{ message?: string }>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const data = await api.get<{ user: User }>('/auth/me')
      setUser(data.user)
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        setUser(null)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo<AuthValue>(
    () => ({
      user,
      loading,
      setUser,
      refresh,
      signIn: async (email, password, isAdminLogin = false) => {
        const data = await api.post<{ user: User }>('/auth/login', { email, password, isAdminLogin })
        setUser(data.user)
        return data.user
      },
      signUp: async (input) => {
        const data = await api.post<{ user?: User; message?: string }>('/auth/register', input)
        if (data.user) setUser(data.user)
        return { message: data.message }
      },
      signOut: async () => {
        try {
          await api.post('/auth/logout')
        } finally {
          setUser(null)
        }
      },
    }),
    [user, loading, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
