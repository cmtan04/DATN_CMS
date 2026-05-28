import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { cmsService } from '../services/cmsService'
import type { AuthUser } from '../types/cms'
import { AuthContext, authStorageKey, type AuthContextValue } from './authContext'

const readStoredUser = (): AuthUser | null => {
  const raw = window.localStorage.getItem(authStorageKey)
  return raw ? (JSON.parse(raw) as AuthUser) : null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => readStoredUser())

  const login = useCallback(async (email: string, password: string) => {
    const authUser = await cmsService.login(email, password)
    window.localStorage.setItem(authStorageKey, JSON.stringify(authUser))
    setUser(authUser)
    return authUser
  }, [])

  const logout = useCallback(() => {
    window.localStorage.removeItem(authStorageKey)
    setUser(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      logout,
    }),
    [login, logout, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
