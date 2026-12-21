export interface LocationReviewItem {
  id: number;
  userId: number;
  locationId: number;
  bookingId: number;
  rating: number;
  comment: string | null;
  ownerReply: string | null;
  repliedAt?: string | null;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
  userFullName: string | null;
  userAvatarUrl: string | null;
}

export interface GetLocationReviewsQuery {
  page?: number;
  limit?: number;
  rating?: number;
  hasReply?: boolean;
}

export interface GetLocationReviewsResponse {
  items: LocationReviewItem[];
  total: number;
  page: number;
  limit: number;
  averageRating: number;
  ratingBreakdown?: Record<string, number>;
}
