import { cmsMockService } from "@shared/services";
import type { DashboardData } from "@shared/types";

export const dashboardApi = {
  async getDashboard(): Promise<DashboardData> {
    return cmsMockService.getDashboard("admin");
  },
};
