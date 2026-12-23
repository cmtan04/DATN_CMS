import { useQuery } from "@tanstack/react-query";
import type { ReportPeriod } from "@shared/hooks";
import { reportsApi } from "../api";

export const useAdminReports = (period: ReportPeriod) => {
  return useQuery({
    queryKey: ["admin-reports", period],
    queryFn: () => reportsApi.getReports(period),
  });
};
