export const OWNER_ENDPOINTS = {
  LIST_OWNERS: "/admin/owners",
  UPDATE_OWNER_STATUS: (userId: string) => `/admin/owners/${userId}/status`,
  REVOCATION: (userId: string) => `/admin/owners/${userId}/revocation`,
  REVOKE: (userId: string) => `/admin/owners/${userId}/revoke`,
} as const;
