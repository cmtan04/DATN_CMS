import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "antd";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { OwnerBookingsPage } from ".";

vi.mock("@modules/auth/hooks", () => ({ useAuth: () => ({ user: { id: 2 } }) }));
vi.mock("@shared/services/mock/mockConfig", () => ({ isMockModeEnabled: () => false }));

const get = vi.spyOn(axiosClient, "get");
const post = vi.spyOn(axiosClient, "post");

const booking = (over = {}) => ({
  id: 7,
  bookingCode: "SHB-07",
  bookingType: "HOURLY",
  locationId: 3,
  locationName: "Nhà A",
  guest: { id: 5, fullName: "Lê Khách", email: null, phoneNumber: null },
  startDate: "2026-12-23",
  endDate: "2026-12-23",
  startTime: "2026-12-23T03:00:00.000Z",
  endTime: "2026-12-23T06:00:00.000Z",
  roomNumber: 1,
  status: 2,
  totalAmount: 1_000_000,
  createdAt: "2026-12-20T03:00:00.000Z",
  contactOpensAt: null,
  noShowState: null,
  canReportNoShow: true,
  cancelledByAdmin: false,
  cancelReason: null,
  ...over,
});
const answer = (row: object) =>
  get.mockResolvedValue({
    data: { data: [row], meta: { page: 1, limit: 10, total: 1, totalPages: 1 } },
  });
const open = async () => {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App>
        <MemoryRouter>
          <OwnerBookingsPage />
        </MemoryRouter>
      </App>
    </QueryClientProvider>,
  );
  return screen.findByRole("row", { name: /SHB-07/ });
};
const confirmReport = async (row: HTMLElement) => {
  fireEvent.click(within(row).getByRole("button", { name: /Báo khách không đến/ }));
  const dialog = await screen.findByRole("dialog");
  for (const text of ["24 giờ", "một nửa tiền cọc", "Quản trị viên duyệt", "không tự rút lại"])
    expect(dialog).toHaveTextContent(text);
  expect(post).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole("button", { name: /Báo khách không đến/ }));
};

beforeEach(() => vi.clearAllMocks());

it("reports a guest who did not come, once confirmed", async () => {
  answer(booking());
  const row = await open();
  expect(within(row).queryByRole("button", { name: /Check-in/ })).toBeNull();
  post.mockImplementation(async () => {
    answer(booking({ status: 6, noShowState: "WAITING_GUEST", canReportNoShow: false }));
    return { data: { guestDeadline: "2026-12-24T08:30:00.000Z" } };
  });
  await confirmReport(row);
  expect(await screen.findByText(/Khách có thể phản hồi tới \d{2}:30 24\/12\/2026/)).toBeInTheDocument();
  expect(await screen.findByText("Chờ khách phản hồi")).toBeInTheDocument();
  expect(post.mock.calls.map(([url]) => url)).toEqual(["/owner/bookings/SHB-07/no-show"]);
  const after = screen.getByRole("row", { name: /SHB-07/ });
  expect(within(after).queryByRole("button", { name: /Báo khách không đến/ })).toBeNull();
});

it("shows why a report was refused and reads the list again", async () => {
  answer(booking());
  const row = await open();
  post.mockRejectedValue({ response: { status: 409, data: { message: "Đã hết hạn báo" } } });
  const reads = get.mock.calls.length;
  await confirmReport(row);
  expect(await screen.findByText("Đã hết hạn báo")).toBeInTheDocument();
  await waitFor(() => expect(get.mock.calls.length).toBeGreaterThan(reads));
});

it("cannot be repeated while it is sent, nor before the list is read again", async () => {
  answer(booking());
  const row = await open();
  let lose: (error: Error) => void = () => undefined;
  post.mockImplementation(() => new Promise((_, reject) => (lose = reject)));
  await confirmReport(row);
  const dialog = screen.getByRole("dialog");
  await waitFor(() => expect(within(dialog).getByRole("button", { name: "Quay lại" })).toBeDisabled());

  // The answer is lost and the list does not come back.
  get.mockReturnValue(new Promise(() => undefined));
  lose(new Error("timeout"));
  expect(await screen.findByText(/^Chưa rõ kết quả/)).toBeInTheDocument();
  const again = within(screen.getByRole("row", { name: /SHB-07/ })).getByRole("button", {
    name: /Báo khách không đến/,
  });
  await waitFor(() => expect(again).toBeDisabled());
  expect(post).toHaveBeenCalledTimes(1);
});

it("offers check-in while the guest may still come", async () => {
  answer(booking({ canReportNoShow: false }));
  const row = await open();
  expect(within(row).getByRole("button", { name: /Check-in/ })).toBeInTheDocument();
  expect(within(row).queryByRole("button", { name: /Báo khách/ })).toBeNull();
});

it("shows why an admin cancelled, and offers no way to cancel", async () => {
  answer(booking({ status: 3, canReportNoShow: false, cancelledByAdmin: true, cancelReason: "Mất điện" }));
  const row = await open();
  fireEvent.click(within(row).getAllByRole("button")[0]);
  const drawer = await screen.findByRole("dialog");
  expect(drawer).toHaveTextContent("Quản trị viên đã hủy");
  expect(drawer).toHaveTextContent("Mất điện");
  expect(within(drawer).queryByRole("button", { name: /Hủy/ })).toBeNull();
});
