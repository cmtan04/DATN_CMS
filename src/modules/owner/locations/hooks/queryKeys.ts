import type { GetLocations } from "../types";

export const locationQueryKeys = {
  all: ["owner", "locations"] as const,
  lists: () => [...locationQueryKeys.all, "list"] as const,
  list: (params: GetLocations) => [...locationQueryKeys.lists(), params] as const,
  /** Outside `all`: a form being filled in keeps what it started from. */
  form: (id?: string) => ["owner-location-form", id] as const,
  lock: (id: string) => [...locationQueryKeys.all, "lock", id] as const,
  types: ["location-types"] as const,
  services: ["location-services"] as const,
};
