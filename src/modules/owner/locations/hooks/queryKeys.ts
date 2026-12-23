import type { GetLocations } from "../types";

export const locationQueryKeys = {
  all: ["owner-locations"] as const,
  lists: () => [...locationQueryKeys.all, "list"] as const,
  list: (params: GetLocations) => [...locationQueryKeys.lists(), params] as const,
  detail: (id?: string) => [...locationQueryKeys.all, "detail", id] as const,
  types: ["location-types"] as const,
  services: ["location-services"] as const,
};
