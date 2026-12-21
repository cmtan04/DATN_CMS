import { App as AntdApp } from "antd";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocationListItem } from "@shared/types";
import { LocationReviewsPanel } from "./index";

const getLocationReviewsMock = vi.fn();
const replyReviewMock = vi.fn();
const reportReviewMock = vi.fn();

vi.mock("../../api/review.api", () => ({
  reviewApi: {
    getLocationReviews: (...args: unknown[]) => getLocationReviewsMock(...args),
    replyReview: (...args: unknown[]) => replyReviewMock(...args),
    reportReview: (...args: unknown[]) => reportReviewMock(...args),
    updateReviewVisibility: vi.fn(),
  },
}));

const renderPanel = (mode: "owner" | "admin" = "owner") => {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <AntdApp>
        <LocationReviewsPanel
          mode={mode}
          locations={[{ id: 10, name: "StayHub Villa" } as LocationListItem]}
          isLoadingLocations={false}
          isErrorLocations={false}
        />
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("LocationReviewsPanel (UC-06)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    getLocationReviewsMock.mockResolvedValue({
      items: [
        {
          id: 1,
          userId: 5,
          locationId: 10,
          bookingId: 99,
          rating: 5,
          comment: "Tuyệt vời",
          ownerReply: "Cảm ơn bạn!",
          repliedAt: "2026-12-21T08:00:00.000Z",
          isHidden: false,
          createdAt: "2026-12-20T08:00:00.000Z",
          updatedAt: "2026-12-21T08:00:00.000Z",
          userFullName: "Nguyen Van A",
          userAvatarUrl: null,
        },
      ],
      total: 1,
      page: 1,
      limit: 10,
      averageRating: 5,
      ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
    });
  });

  it("renders ratingBreakdown, repliedAt, and submits owner report", async () => {
    reportReviewMock.mockResolvedValueOnce({ id: 7, status: "PENDING" });
    renderPanel("owner");

    expect(await screen.findByText("Tuyệt vời")).toBeInTheDocument();
    expect(screen.getByText("5★: 1")).toBeInTheDocument();
    expect(screen.getByText(/Phản hồi của chủ cơ sở ·/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Báo cáo/i }));
    fireEvent.change(
      await screen.findByPlaceholderText(/Mô tả nội dung vi phạm/i),
      { target: { value: "Nội dung spam" } },
    );
    fireEvent.click(screen.getByRole("button", { name: /Gửi báo cáo/i }));

    await waitFor(() => {
      expect(reportReviewMock).toHaveBeenCalledWith(1, "Nội dung spam");
    });
  });
});
