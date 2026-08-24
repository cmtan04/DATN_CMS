export const OWNER_ENDPOINTS = {
  LIST_OWNERS: "/admin/owners",
  UPDATE_OWNER_STATUS: (userId: string) => `/admin/owners/${userId}/status`,
} as const;
