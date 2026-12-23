import { useQuery } from "@tanstack/react-query";
import type { AdminReportQuery } from "@shared/hooks";
import { reportsApi } from "../api";

export const useAdminReports = (filter: AdminReportQuery) => {
  return useQuery({
    queryKey: ["admin-reports", filter],
    queryFn: () => reportsApi.getReports(filter),
  });
};

export const useReportProvinces = () =>
  useQuery({
    queryKey: ["admin-report-provinces"],
    queryFn: () => reportsApi.getProvinces(),
  });
