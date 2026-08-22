import type { UserRole } from '@shared/types'

export const reportsQueryKeys = {
  all: ['reports'] as const,
  detail: (role: UserRole, hostId?: string) =>
    [...reportsQueryKeys.all, 'detail', role, hostId ?? 'all'] as const,
}
