import type { CmsSection, UserRole } from '@shared/types'
import type { User } from '../types'

export const ADMIN_USER_ROLE = 0
export const HOST_USER_ROLE = 1

export type RoleRouteKey = 'dashboard' | 'reports' | CmsSection

export const roleRouteKeys: Record<UserRole, RoleRouteKey[]> = {
  admin: ['dashboard', 'hosts', 'rooms', 'users', 'reports'],
  host: ['dashboard', 'rooms', 'calendar', 'customers', 'reports'],
}

export const isRouteKeyAllowedForRole = (
  role: UserRole,
  routeKey?: string,
) => {
  if (!routeKey) {
    return true
  }

  return roleRouteKeys[role].includes(routeKey as RoleRouteKey)
}

export const getUserRoleName = (userRole?: number): UserRole | null => {
  if (userRole === ADMIN_USER_ROLE) {
    return 'admin'
  }

  if (userRole === HOST_USER_ROLE) {
    return 'host'
  }

  return null
}

export const getUserRoleDashboardPath = (userRole?: number) => {
  const roleName = getUserRoleName(userRole)

  return roleName ? `/${roleName}/dashboard` : null
}

export const getUserHostId = (user?: User | null) => {
  if (!user || getUserRoleName(user.userRole) !== 'host') {
    return undefined
  }

  return user.hostId ? String(user.hostId) : `host-${user.id}`
}

export const isPathAllowedForUserRole = (path: string, userRole?: number) => {
  const roleName = getUserRoleName(userRole)

  if (!roleName) {
    return false
  }

  const [pathname] = path.split(/[?#]/)
  const [prefix, routeKey] = pathname.split('/').filter(Boolean)

  return prefix === roleName && isRouteKeyAllowedForRole(roleName, routeKey)
}
