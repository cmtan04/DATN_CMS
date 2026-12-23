import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { bookingsApi } from "../../api";
import { bookingOf, listOf, renderAdmin } from "../../testUtils";
import { AdminBookingsPage } from ".";

const list = vi.spyOn(bookingsApi, "list");
const open = (url = "/admin/bookings") => renderAdmin(<AdminBookingsPage />, url);
const openRow = async () =>
  fireEvent.click(await screen.findByRole("button", { name: /Xem/ }));

beforeEach(() => {
  vi.clearAllMocks();
  list.mockResolvedValue(listOf([bookingOf()]));
});

it("sends the filters of the URL, and ignores values it does not know", async () => {
  const { unmount } = open(
    "/admin/bookings?status=created&noShowState=CLOSED&sortBy=amount&sortOrder=ASC&search=SHB",
  );
  await screen.findByText("SHB-07");
  expect(list).toHaveBeenLastCalledWith({
    page: 1, limit: 10, search: "SHB", status: 0, noShowState: "CLOSED", sortBy: "amount", sortOrder: "ASC",
  });
  unmount();

  open("/admin/bookings?status=la&noShowState=la&sortBy=la&limit=500");
  await screen.findByText("SHB-07");
  expect(list).toHaveBeenLastCalledWith({
    page: 1, limit: 100, search: undefined, status: undefined, noShowState: undefined, sortBy: "date", sortOrder: "DESC",
  });
});

it("shows the disputes of the whole system, and filters by nothing else", async () => {
  list.mockResolvedValue(listOf([bookingOf()], 3));
  open("/admin/bookings?status=confirmed&search=SHB&page=1");
  fireEvent.click(await screen.findByRole("button", { name: /3 đơn tranh chấp/ }));
  await waitFor(() =>
    expect(list).toHaveBeenLastCalledWith(
      expect.objectContaining({ noShowState: "DISPUTED", status: undefined, search: undefined }),
    ),
  );
  expect(screen.getByPlaceholderText(/Tìm mã đơn/)).toHaveValue("");
});

it("hides the disputes when there are none", async () => {
  open();
  await screen.findByText("SHB-07");
  expect(screen.queryByText(/đơn tranh chấp/)).toBeNull();
});

it("shows a disputed booking in full", async () => {
  list.mockResolvedValue(
    listOf([
      bookingOf({
        status: 6,
        noShowState: "DISPUTED",
        noShowReportedByOwner: true,
        noShowAt: "2026-12-25T07:00:00.000Z",
        arrivalNote: "Tôi đã đến",
      }),
    ]),
  );
  open();
  await openRow();
  const drawer = await screen.findByRole("dialog");
  for (const text of [
    "SHB-07", "Lê Khách", "khach@example.test", "0900000005", "Nhà A", "Trần Chủ", "Theo giờ",
    "300.001", "Không đến", "Tranh chấp", "Chủ cơ sở báo lúc", "3 / 40 đơn đã kết thúc", "Tôi đã đến",
  ])
    expect(drawer).toHaveTextContent(text);
  expect(within(drawer).getByRole("button", { name: "Hủy đơn" })).toBeInTheDocument();
  expect(within(drawer).getByRole("button", { name: "Kết luận tranh chấp" })).toBeInTheDocument();
});

it("shows who cancelled and why, and offers nothing more", async () => {
  list.mockResolvedValue(
    listOf([
      bookingOf({
        status: 3,
        cancelledByAdmin: true,
        cancelReason: "Mất điện",
        guest: { id: 5, fullName: null, email: null, phone: null },
        location: { id: 3, name: null },
        owner: { id: null, fullName: null, reportedNoShowCount: 0, finishedCount: 0 },
      }),
    ]),
  );
  open();
  await openRow();
  const drawer = await screen.findByRole("dialog");
  for (const text of ["Quản trị viên", "Mất điện", "Khách #5", "Địa điểm #3"])
    expect(drawer).toHaveTextContent(text);
  expect(within(drawer).queryByRole("button", { name: "Hủy đơn" })).toBeNull();
});

it("keeps showing a booking that left the list, without any action", async () => {
  open();
  await openRow();
  fireEvent.click(await screen.findByRole("button", { name: "Hủy đơn" }));
  list.mockResolvedValue(listOf([]));
  vi.spyOn(bookingsApi, "cancel").mockRejectedValue(new Error("timeout"));
  // Read by its code before sending, then gone from the list read afterwards.
  list.mockResolvedValueOnce(listOf([bookingOf()]));
  fireEvent.change(screen.getByLabelText("Lý do hủy"), { target: { value: "Mất điện" } });
  fireEvent.click(screen.getByRole("button", { name: "Hủy đơn và hoàn cọc" }));

  expect(await screen.findByText(/không còn trong danh sách/)).toBeInTheDocument();
  expect(screen.getByLabelText("Lý do hủy")).toHaveValue("Mất điện");
  expect(screen.queryByRole("button", { name: "Hủy đơn" })).toBeNull();
});
