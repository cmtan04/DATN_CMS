import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "../api";

export const useOwnerDashboard = (ownerId?: string) => {
  return useQuery({
    queryKey: ["owner-dashboard", ownerId],
    queryFn: () => dashboardApi.getDashboard(ownerId),
  });
};
