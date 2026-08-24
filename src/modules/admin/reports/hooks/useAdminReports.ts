import { useQuery } from "@tanstack/react-query";
import { reportsApi } from "../api";

export const useAdminReports = () => {
  return useQuery({
    queryKey: ["admin-reports"],
    queryFn: () => reportsApi.getReports(),
  });
};
