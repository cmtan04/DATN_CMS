import { useQuery } from "@tanstack/react-query";
import { axiosClient } from "./axiosClient";

export interface Bank {
  bin: string;
  name: string;
}

/** Banks that can receive a transfer. The list does not change in a session. */
export const useBanks = () =>
  useQuery({
    queryKey: ["banks"],
    queryFn: async () => (await axiosClient.get<Bank[]>("/banks")).data,
    staleTime: Infinity,
  });
