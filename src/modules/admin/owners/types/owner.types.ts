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
