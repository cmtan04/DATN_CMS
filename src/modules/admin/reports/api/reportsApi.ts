import { cmsMockService } from "@shared/services";
import type { ReportData } from "@shared/types";

export const reportsApi = {
  async getReports(): Promise<ReportData> {
    return cmsMockService.getReports("admin");
  },
};
