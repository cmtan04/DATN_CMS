import { useQuery } from "@tanstack/react-query";
import { reportsApi } from "../api";

export const useOwnerReports = (ownerId?: string) => {
  return useQuery({
    queryKey: ["owner-reports", ownerId],
    queryFn: () => reportsApi.getReports(ownerId),
  });
};
