import { useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'
import type { UserRole } from '../types/cms'

const demoHostId = 'host-1'

export const useCurrentAccess = () => {
  const { user } = useAuth()
  const location = useLocation()
  const routeRole: UserRole = location.pathname.startsWith('/admin') ? 'admin' : 'host'
  const role = user?.role ?? routeRole

  return {
    user,
    role,
    hostId: role === 'host' ? (user?.hostId ?? demoHostId) : undefined,
    isDemoAccess: !user,
  }
}
