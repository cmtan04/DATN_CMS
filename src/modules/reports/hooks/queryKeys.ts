import type { UserRole } from '../../../shared/types'

export const reportsQueryKeys = {
  root: () => ['reports'] as const,
  detail: (role: UserRole, hostId?: string) => ['reports', role, hostId] as const,
}
