import { useQuery } from '@tanstack/react-query'
import type { UserRole } from '@shared/types'
import { reportsApi } from '../api'
import { reportsQueryKeys } from './queryKeys'

export const useReports = (role: UserRole, hostId?: string) =>
  useQuery({
    queryKey: reportsQueryKeys.detail(role, hostId),
    queryFn: () => reportsApi.getReports(role, hostId),
  })
