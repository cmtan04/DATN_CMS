import { useQuery } from "@tanstack/react-query";
import type { ReportPeriod } from "@shared/hooks";
import { dashboardApi } from "../api";

export const useAdminDashboard = (period: ReportPeriod) => {
  return useQuery({
    queryKey: ["admin-dashboard", period],
    queryFn: () => dashboardApi.getDashboard(period),
  });
};
