import { cmsMockService } from '@shared/services'
import type { ReportData, UserRole } from '@shared/types'

export const reportsApi = {
  async getReports(role: UserRole, hostId?: string): Promise<ReportData> {
    return cmsMockService.getReports(role, hostId)
  },
}
