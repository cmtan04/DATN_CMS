import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { reviewApi } from "../api/review.api";
import type {
  GetLocationReviewsQuery,
  GetLocationReviewsResponse,
} from "../types/review.types";

export const reviewQueryKeys = {
  byLocation: (locationId: number, query: GetLocationReviewsQuery) =>
    ["location-reviews", locationId, query] as const,
};

export const useLocationReviewsQuery = (
  locationId: number | undefined,
  query: GetLocationReviewsQuery,
) =>
  useQuery({
    queryKey: reviewQueryKeys.byLocation(locationId ?? 0, query),
    queryFn: () => reviewApi.getLocationReviews(locationId!, query),
    enabled: Boolean(locationId),
  });

export const useReplyReviewMutation = (
  locationId: number | undefined,
  query: GetLocationReviewsQuery,
) => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: ({
      reviewId,
      ownerReply,
    }: {
      reviewId: number;
      ownerReply: string;
    }) => reviewApi.replyReview(reviewId, ownerReply),
    onSuccess: async (updated) => {
      if (locationId) {
        queryClient.setQueryData<GetLocationReviewsResponse>(
          reviewQueryKeys.byLocation(locationId, query),
          (old) =>
            old
              ? {
                  ...old,
                  items: old.items.map((item) =>
                    item.id === updated.id
                      ? {
                          ...item,
                          ownerReply: updated.ownerReply,
                          repliedAt: updated.repliedAt ?? item.repliedAt,
                        }
                      : item,
                  ),
                }
              : old,
        );
        await queryClient.invalidateQueries({
          queryKey: ["location-reviews", locationId],
        });
      }
      message.success("Đã gửi phản hồi đánh giá.");
    },
    onError: () => {
      message.error("Không thể gửi phản hồi. Vui lòng thử lại.");
    },
  });
};

export const useUpdateReviewVisibilityMutation = (
  locationId: number | undefined,
  query: GetLocationReviewsQuery,
) => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: ({
      reviewId,
      isHidden,
    }: {
      reviewId: number;
      isHidden: boolean;
    }) => reviewApi.updateReviewVisibility(reviewId, isHidden),
    onSuccess: async (updated) => {
      if (locationId) {
        queryClient.setQueryData<GetLocationReviewsResponse>(
          reviewQueryKeys.byLocation(locationId, query),
          (old) =>
            old
              ? {
                  ...old,
                  items: old.items.map((item) =>
                    item.id === updated.id
                      ? { ...item, isHidden: updated.isHidden }
                      : item,
                  ),
                }
              : old,
        );
        await queryClient.invalidateQueries({
          queryKey: ["location-reviews", locationId],
        });
      }
      message.success(
        updated.isHidden ? "Đã ẩn đánh giá." : "Đã hiển thị lại đánh giá.",
      );
    },
    onError: () => {
      message.error("Không thể cập nhật trạng thái hiển thị đánh giá.");
    },
  });
};

export const useReportReviewMutation = () => {
  const { message } = App.useApp();

  return useMutation({
    mutationFn: ({ reviewId, reason }: { reviewId: number; reason: string }) =>
      reviewApi.reportReview(reviewId, reason),
    onSuccess: () => {
      message.success("Đã gửi báo cáo vi phạm cho quản trị viên.");
    },
    onError: (error) => {
      const apiMsg = axios.isAxiosError(error)
        ? (error.response?.data as { message?: string | string[] } | undefined)?.message
        : undefined;
      const msg = Array.isArray(apiMsg)
        ? apiMsg.join("; ")
        : typeof apiMsg === "string" && apiMsg.trim()
          ? apiMsg
          : "Không thể gửi báo cáo vi phạm. Vui lòng thử lại.";
      message.error(msg);
    },
  });
};
