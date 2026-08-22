import type { CmsSection, UserRole } from '@shared/types'
import type { User } from '../types'

export const ADMIN_USER_ROLE = 0
export const HOST_USER_ROLE = 1
export const CUSTOMER_USER_ROLE = 2

export type RoleRouteKey = 'dashboard' | 'reports' | CmsSection

export const roleRouteKeys: Record<UserRole, RoleRouteKey[]> = {
  admin: ['dashboard', 'hosts', 'locations', 'users', 'bookings', 'reports'],
  host: ['dashboard', 'locations', 'calendar', 'customers', 'bookings', 'reports'],
}

export const isRouteKeyAllowedForRole = (
  role: UserRole,
  routeKey?: string,
): boolean => {
  if (!routeKey) {
    return true
  }

  return roleRouteKeys[role]?.includes(routeKey as RoleRouteKey) ?? false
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

export const getUserRoleDashboardPath = (userRole?: number): string | null => {
  const roleName = getUserRoleName(userRole)

  return roleName ? `/${roleName}/dashboard` : null
}

export const getUserHostId = (user?: User | null): string | undefined => {
  if (!user || getUserRoleName(user.userRole) !== 'host') {
    return undefined
  }

  return user.hostId ? String(user.hostId) : `host-${user.id}`
}

export const isPathAllowedForUserRole = (path: string, userRole?: number): boolean => {
  const roleName = getUserRoleName(userRole)

  if (!roleName) {
    return false
  }

  const [pathname] = path.split(/[?#]/)
  const [prefix, routeKey] = pathname.split('/').filter(Boolean)

  return prefix === roleName && isRouteKeyAllowedForRole(roleName, routeKey)
}

