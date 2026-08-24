import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "../api";

export const useAdminDashboard = () => {
  return useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => dashboardApi.getDashboard(),
  });
};
