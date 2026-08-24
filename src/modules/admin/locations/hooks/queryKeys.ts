import type { GetLocations } from "../types";

export const adminLocationQueryKeys = {
  all: ["admin-locations"] as const,
  lists: () => [...adminLocationQueryKeys.all, "list"] as const,
  list: (params?: GetLocations) =>
    [...adminLocationQueryKeys.lists(), params] as const,
  types: ["locations", "types"] as const,
};

export const locationQueryKeys = adminLocationQueryKeys;
