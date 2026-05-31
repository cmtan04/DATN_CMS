import type { ListRecordsParams, UserRole } from '../../../shared/types'

export const recordsQueryKeys = {
  dashboardRoot: () => ['dashboard'] as const,
  dashboard: (role: UserRole, hostId?: string) => ['dashboard', role, hostId] as const,
  reportsRoot: () => ['reports'] as const,
  roomTypes: () => ['rooms', 'types'] as const,
  roomServices: () => ['rooms', 'services'] as const,
  rooms: (role: UserRole) => ['rooms', role] as const,
  roomsRoot: () => ['rooms'] as const,
  recordsRoot: () => ['records'] as const,
  records: (params: ListRecordsParams) => ['records', params] as const,
}
