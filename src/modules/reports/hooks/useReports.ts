import { useQuery } from '@tanstack/react-query'
import type { UserRole } from '../../../shared/types'
import { cmsService } from '../../records/api'
import { reportsQueryKeys } from './queryKeys'

export const useReports = (role: UserRole, hostId?: string) =>
  useQuery({
    queryKey: reportsQueryKeys.detail(role, hostId),
    queryFn: () => cmsService.getReports(role, hostId),
  })
