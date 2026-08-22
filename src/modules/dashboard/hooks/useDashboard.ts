import { useQuery } from '@tanstack/react-query'
import type { UserRole } from '@shared/types'
import { dashboardApi } from '../api'
import { dashboardQueryKeys } from './queryKeys'

export const useDashboard = (role: UserRole, hostId?: string) =>
  useQuery({
    queryKey: dashboardQueryKeys.summary(role, hostId),
    queryFn: () => dashboardApi.getDashboard(role, hostId),
  })
