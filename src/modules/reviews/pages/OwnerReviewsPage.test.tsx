import { App } from "antd";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { OwnerReviewsPage } from "./OwnerReviewsPage";

const getLocationReviews = vi.hoisted(() => vi.fn());
vi.mock("../api/review.api", () => ({ reviewApi: { getLocationReviews } }));
vi.mock("@modules/owner/locations/api", () => ({
  locationsApi: {
    listLocations: () =>
      Promise.resolve({
        data: [
          { id: 1, name: "Nhà A" },
          { id: 2, name: "Nhà B" },
        ],
      }),
  },
}));

it("shows the location a notification is about, also when already open", async () => {
  getLocationReviews.mockResolvedValue({ items: [], meta: { total: 0 } });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <App>
        <MemoryRouter initialEntries={["/owner/reviews?location=Nh%C3%A0%20B"]}>
          <Link to="/owner/reviews?location=gone">other</Link>
          <OwnerReviewsPage />
        </MemoryRouter>
      </App>
    </QueryClientProvider>,
  );
  const last = () => getLocationReviews.mock.lastCall?.[0] as number;
  await waitFor(() => expect(last()).toBe(2));
  expect(getLocationReviews.mock.calls.every(([id]) => id === 2)).toBe(true);
  // A renamed location falls back to the first one.
  fireEvent.click(screen.getByText("other"));
  await waitFor(() => expect(last()).toBe(1));
});
