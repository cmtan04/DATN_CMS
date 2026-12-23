import { useQuery } from "@tanstack/react-query";
import type { AdminReportQuery } from "@shared/hooks";
import { dashboardApi } from "../api";

export const useAdminDashboard = (filter: AdminReportQuery) => {
  return useQuery({
    queryKey: ["admin-dashboard", filter],
    queryFn: () => dashboardApi.getDashboard(filter),
  });
};
