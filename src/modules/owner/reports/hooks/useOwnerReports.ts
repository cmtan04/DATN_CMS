import { useQuery } from "@tanstack/react-query";
import type { ReportFilter } from "@shared/hooks";
import { reportsApi } from "../api";

export const useOwnerReports = (filter: ReportFilter, ownerId?: string) => {
  return useQuery({
    queryKey: ["owner-reports", ownerId, filter],
    queryFn: () => reportsApi.getReports(filter, ownerId),
  });
};
