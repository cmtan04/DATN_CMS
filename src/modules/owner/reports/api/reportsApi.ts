import { cmsMockService } from "@shared/services";
import type { ReportData } from "@shared/types";

export const reportsApi = {
  async getReports(ownerId?: string): Promise<ReportData> {
    return cmsMockService.getReports("owner", ownerId);
  },
};
