import type { ListRecordsParams, UserRole } from "@shared/types";

export const recordsQueryKeys = {
  dashboardRoot: () => ["dashboard"] as const,
  dashboard: (role: UserRole, hostId?: string) =>
    ["dashboard", role, hostId] as const,
  reportsRoot: () => ["reports"] as const,
  locationTypes: () => ["locations", "types"] as const,
  locationServices: () => ["locations", "services"] as const,
  locations: (role: UserRole) => ["locations", role] as const,
  locationsRoot: () => ["locations"] as const,
  hostsRoot: () => ["hosts"] as const,
  hosts: (status?: string) => ["hosts", status] as const,
  recordsRoot: () => ["records"] as const,
  records: (params: ListRecordsParams) => ["records", params] as const,
};
