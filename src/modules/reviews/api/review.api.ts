import { axiosClient } from "@shared/services";
import type {
  GetLocationReviewsQuery,
  GetLocationReviewsResponse,
  LocationReviewItem,
} from "../types/review.types";

export const reviewApi = {
  async getLocationReviews(
    locationId: number,
    query: GetLocationReviewsQuery = { page: 1, limit: 10 },
  ): Promise<GetLocationReviewsResponse> {
    const { data } = await axiosClient.get<GetLocationReviewsResponse>(
      `/location-reviews/location/${locationId}`,
      { params: query },
    );
    return data;
  },

  async replyReview(
    reviewId: number,
    ownerReply: string,
  ): Promise<LocationReviewItem> {
    const { data } = await axiosClient.patch<LocationReviewItem>(
      `/location-reviews/${reviewId}/reply`,
      { ownerReply },
    );
    return data;
  },

  async updateReviewVisibility(
    reviewId: number,
    isHidden: boolean,
  ): Promise<LocationReviewItem> {
    const { data } = await axiosClient.patch<LocationReviewItem>(
      `/location-reviews/${reviewId}/visibility`,
      { isHidden },
    );
    return data;
  },

  async reportReview(reviewId: number, reason: string): Promise<{ id: number; status: string }> {
    const { data } = await axiosClient.post<{ id: number; status: string }>(
      `/location-reviews/${reviewId}/report`,
      { reason },
    );
    return data;
  },
};
