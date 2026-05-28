import { createContext } from 'react'
import type { AuthUser } from '../types/cms'

export interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<AuthUser>
  logout: () => void
}

export const authStorageKey = 'cms-datn-auth-user'
export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
