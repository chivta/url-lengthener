import { createContext, ReactNode, useContext, useEffect, useState } from 'react'
import * as authApi from '../api/auth'
import { User } from '../api/auth'
import { auth } from '../lib/zitadelAuth'

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: () => Promise<void>
  register: () => Promise<void>
  logout: () => void
  handleCallback: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  async function loadUser() {
    const token = await auth.accessToken()
    setUser(token ? await authApi.me().catch(() => null) : null)
  }

  useEffect(() => {
    loadUser().finally(() => setLoading(false))
  }, [])

  async function handleCallback() {
    await auth.handleCallback()
    await loadUser()
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login: () => auth.signIn(),
        register: () => auth.signIn(true),
        logout: () => auth.signOut(),
        handleCallback,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
