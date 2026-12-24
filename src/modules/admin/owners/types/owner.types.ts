import type { PaginatedMeta, SortOrder } from "@shared/types";

export type AdminOwnerStatusQuery = "pending" | "approved" | "rejected";
export type UpdateAdminOwnerStatus = "approved" | "rejected";
export type AdminOwnerSortBy = "createdAt" | "email" | "ownerRequestStatus";

export interface AdminOwnerProfile {
  fullName: string;
  phoneNumber: string;
  avatarUrl?: string;
}

export interface AdminOwnerApplication {
  id: number;
  businessName: string;
  businessAddress: string;
  identityDocUrl?: string | null;
  description?: string | null;
  status: number;
  rejectReason?: string | null;
  reviewedBy?: number | null;
  reviewedAt?: string | null;
}

export interface AdminOwner {
  id: number;
  email: string;
  userRole: number;
  ownerRequestStatus: number;
  profile: AdminOwnerProfile | null;
  application?: AdminOwnerApplication | null;
  updatedAt: string;
}

export interface AdminOwnerListQuery {
  page?: number;
  limit?: number;
  sortBy?: AdminOwnerSortBy;
  sortOrder?: SortOrder;
  keyword?: string;
  status?: AdminOwnerStatusQuery;
}

export interface AdminOwnersResponse {
  data: AdminOwner[];
  meta: PaginatedMeta;
}

export interface PayoutTotals {
  count: number;
  /** VND */
  amount: number;
}

export interface OwnerRevocationPreview {
  canRevoke: boolean;
  /** Blocks: bookings that are not finished. */
  openBookings: number;
  /** Blocks: transfers that are running. */
  processingPayouts: PayoutTotals;
  /** Blocks: unpaid, the bank account is known. */
  payablePayouts: PayoutTotals;
  /** Does not block: owed, but there is no bank account to pay to. */
  payoutsWithoutAccount: PayoutTotals;
  /** Places that are on and will be hidden. */
  activeLocations: number;
}

export interface RevokeOwnerResult {
  id: number;
  userRole: number;
  hiddenLocations: number;
}
