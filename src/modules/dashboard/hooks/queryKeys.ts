import type { UserRole } from '@shared/types'

export const dashboardQueryKeys = {
  all: ['dashboard'] as const,
  summary: (role: UserRole, hostId?: string) =>
    [...dashboardQueryKeys.all, 'summary', role, hostId ?? 'all'] as const,
}
