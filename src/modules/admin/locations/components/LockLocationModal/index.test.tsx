import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { LocationRecord } from "@shared/types";
import { refusal } from "../../../transfers/testUtils";
import { renderAdmin } from "../../../bookings/testUtils";
import { locationApi } from "../../api/location.api";
import { LockLocationModal } from ".";

const onClose = vi.fn();
const upcoming = vi.spyOn(locationApi, "getUpcomingBookings");
const update = vi.spyOn(locationApi, "updateLocationStatus");

const counts = (count: number, paidCount = count, depositTotal = paidCount * 100_000) => ({
  count,
  paidCount,
  depositTotal,
});
const answer = (bookings?: { cancelled: number; failed: number[]; remaining: number }) => ({
  id: 1,
  isLocked: true,
  isActive: false,
  ...(bookings ? { bookings } : {}),
});
const open = (status: LocationRecord["status"] = "active") =>
  renderAdmin(
    <LockLocationModal
      location={{ id: "1", title: "Nhà A", status } as LocationRecord}
      onClose={onClose}
    />,
  );
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const type = (value: string) =>
  fireEvent.change(screen.getByLabelText("Lý do"), { target: { value } });

beforeEach(() => {
  vi.clearAllMocks();
  upcoming.mockReset().mockResolvedValue(counts(0));
  update.mockReset().mockResolvedValue(answer());
});

it("needs only a reason when nobody is coming", async () => {
  open();
  await screen.findByText("Không còn đơn sắp tới.");
  expect(screen.queryByRole("radio")).toBeNull();
  fireEvent.click(button("Khóa địa điểm"));
  expect(await screen.findByText("Vui lòng nhập lý do.")).toBeInTheDocument();
  type(" Vi phạm ");
  fireEvent.click(button("Khóa địa điểm"));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(update.mock.calls).toEqual([["1", { isLocked: true, lockReason: "Vi phạm" }]]);
});

it("shows whom it affects and makes the admin choose", async () => {
  upcoming.mockResolvedValue(counts(4, 3, 1_200_000));
  open();
  expect(await screen.findByText(/4 đơn sắp tới · 3 đơn đã trả cọc · Tổng cọc 1\.200\.000/)).toBeInTheDocument();
  for (const radio of screen.getAllByRole("radio")) expect(radio).not.toBeChecked();
  type("Vi phạm");
  fireEvent.click(button("Khóa địa điểm"));
  expect(await screen.findByText("Vui lòng chọn hủy hay giữ các đơn.")).toBeInTheDocument();
  expect(update).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("radio", { name: /Giữ các đơn/ }));
  fireEvent.click(button("Khóa địa điểm"));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(update).toHaveBeenCalledWith("1", {
    isLocked: true, lockReason: "Vi phạm", cancelBookings: false,
  });
});

it("reports a partial cancellation and goes on with the same reason", async () => {
  upcoming.mockResolvedValue(counts(4));
  update.mockImplementationOnce(async () => {
    upcoming.mockResolvedValue(counts(1));
    return answer({ cancelled: 3, failed: [9], remaining: 1 });
  });
  open();
  fireEvent.click(await screen.findByRole("radio", { name: /Hủy hết/ }));
  type("Vi phạm");
  fireEvent.click(button("Khóa địa điểm"));
  expect(await screen.findByText(/Đã hủy 3 đơn · 1 đơn lỗi · Còn 1 đơn/)).toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();

  update.mockImplementationOnce(async () => {
    upcoming.mockResolvedValue(counts(0));
    return answer({ cancelled: 1, failed: [], remaining: 0 });
  });
  const more = await screen.findByRole("button", { name: "Hủy tiếp 1 đơn" });
  await waitFor(() => expect(more).toBeEnabled());
  fireEvent.click(more);
  expect(await screen.findByText(/Đã hủy 1 đơn · 0 đơn lỗi · Còn 0 đơn/)).toBeInTheDocument();
  expect(update).toHaveBeenLastCalledWith("1", {
    isLocked: true, lockReason: "Vi phạm", cancelBookings: true,
  });
  await waitFor(() => expect(screen.queryByRole("button", { name: /^Hủy/ })).toBeNull());
});

it("tells about a guest who booked just before the lock", async () => {
  open();
  await screen.findByText("Không còn đơn sắp tới.");
  upcoming.mockResolvedValue(counts(1));
  type("Vi phạm");
  fireEvent.click(button("Khóa địa điểm"));
  expect(await screen.findByText(/Có thêm 1 đơn được đặt ngay trước khi khóa/)).toBeInTheDocument();
  expect(await screen.findByRole("button", { name: "Hủy 1 đơn" })).toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
});

it("says that the count is unknown when it cannot be read after locking", async () => {
  open();
  await screen.findByText("Không còn đơn sắp tới.");
  upcoming.mockRejectedValue(new Error("timeout"));
  type("Vi phạm");
  fireEvent.click(button("Khóa địa điểm"));
  expect(await screen.findByText(/đã khóa, nhưng chưa rõ còn bao nhiêu đơn/)).toBeInTheDocument();
  expect(await screen.findByRole("button", { name: "Thử lại" })).toBeInTheDocument();
});

it("does not lock before the count is known", async () => {
  upcoming.mockRejectedValueOnce(refusal("Lỗi đọc", 500));
  open();
  expect(await screen.findByText("Lỗi đọc")).toBeInTheDocument();
  expect(button("Khóa địa điểm")).toBeDisabled();
  fireEvent.click(button("Thử lại"));
  await waitFor(() => expect(button("Khóa địa điểm")).toBeEnabled());
});

it("keeps the input and reads the count again after a lost answer", async () => {
  upcoming.mockResolvedValue(counts(2));
  update.mockRejectedValue(new Error("timeout"));
  open();
  fireEvent.click(await screen.findByRole("radio", { name: /Hủy hết/ }));
  type("Vi phạm");
  upcoming.mockReturnValue(new Promise(() => undefined));
  fireEvent.click(button("Khóa địa điểm"));
  expect(await screen.findByText(/^Chưa rõ kết quả/)).toBeInTheDocument();
  expect(screen.getByLabelText("Lý do")).toHaveValue("Vi phạm");
  await waitFor(() => expect(button("Khóa địa điểm")).toBeDisabled());
  expect(update).toHaveBeenCalledTimes(1);
});

it("only cancels bookings when the location is locked already", async () => {
  upcoming.mockResolvedValue(counts(2));
  const { unmount } = open("locked");
  const cancel = await screen.findByRole("button", { name: "Hủy 2 đơn" });
  expect(screen.queryByRole("radio")).toBeNull();
  type("Đóng cửa");
  fireEvent.click(cancel);
  await waitFor(() =>
    expect(update).toHaveBeenCalledWith("1", {
      isLocked: true, lockReason: "Đóng cửa", cancelBookings: true,
    }),
  );
  unmount();

  upcoming.mockResolvedValue(counts(0));
  open("locked");
  await screen.findByText("Không còn đơn sắp tới.");
  expect(screen.queryByRole("button", { name: /^Hủy/ })).toBeNull();
});
