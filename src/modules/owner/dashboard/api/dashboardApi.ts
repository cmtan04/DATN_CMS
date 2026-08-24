import { cmsMockService } from "@shared/services";
import type { DashboardData } from "@shared/types";

export const dashboardApi = {
  async getDashboard(ownerId?: string): Promise<DashboardData> {
    return cmsMockService.getDashboard("owner", ownerId);
  },
};
