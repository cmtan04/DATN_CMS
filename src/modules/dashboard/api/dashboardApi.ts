import { cmsMockService } from '@shared/services'
import type { DashboardData, UserRole } from '@shared/types'

export const dashboardApi = {
  async getDashboard(role: UserRole, hostId?: string): Promise<DashboardData> {
    return cmsMockService.getDashboard(role, hostId)
  },
}
