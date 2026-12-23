import { onlineManager } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { refusal } from "../../../transfers/testUtils";
import { bookingsApi, type AdminBookingRow } from "../../api";
import { bookingOf, listOf, renderAdmin } from "../../testUtils";
import { CancelBookingModal } from ".";

const onDone = vi.fn();
const onClose = vi.fn();
const cancel = vi.spyOn(bookingsApi, "cancel");
const list = vi.spyOn(bookingsApi, "list");

const open = (over: Partial<AdminBookingRow> = {}) => {
  const booking = bookingOf(over);
  list.mockResolvedValue(listOf([booking]));
  renderAdmin(<CancelBookingModal booking={booking} onClose={onClose} onDone={onDone} />);
};
const submit = () => fireEvent.click(screen.getByRole("button", { name: /^Hủy đơn/ }));
const type = (value: string) =>
  fireEvent.change(screen.getByLabelText("Lý do hủy"), { target: { value } });

beforeEach(() => {
  vi.clearAllMocks();
  cancel.mockResolvedValue({
    bookingCode: "SHB-07",
    bookingStatus: 3,
    refundAmount: 300_001,
    refundRequestId: 4,
  });
});
afterEach(() => onlineManager.setOnline(true));

it("says what happens to the money, and needs a reason", async () => {
  open();
  expect(screen.getByText(/hoàn 100% cọc: 300\.001.*Chủ cơ sở không được chia/)).toBeInTheDocument();
  expect(screen.queryByText(/đã nhận phòng/)).toBeNull();
  type("   ");
  submit();
  expect(await screen.findByText("Vui lòng nhập lý do hủy.")).toBeInTheDocument();
  expect(list).not.toHaveBeenCalled();
});

it("sends once, trimmed, and reports the refund the API made", async () => {
  open();
  type("  Mất điện ");
  submit();
  submit();
  expect(await screen.findByText(/Khách được hoàn 300\.001.*chờ khách khai tài khoản/)).toBeInTheDocument();
  expect(cancel.mock.calls).toEqual([[7, "Mất điện"]]);
  expect(onDone).toHaveBeenCalledTimes(1);
});

it("promises no refund for an unpaid booking, but tells about a late payment", () => {
  open({ status: 1, depositAmount: 0 });
  expect(screen.getByText(/Nếu tiền đến sau, khách được hoàn 100%/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Hủy đơn" })).toBeEnabled();
});

it.each([
  ["the guest paid", { status: 1, depositAmount: 0 }, { status: 2 }, /hoàn 100% cọc: 300\.001/],
  ["the guest checked in", { status: 2 }, { status: 5 }, /đang ghi nhận khách đã nhận phòng/],
])("asks again when %s meanwhile", async (_, before, after, shown) => {
  open(before);
  list.mockResolvedValue(listOf([bookingOf(after)]));
  type("Mất điện");
  submit();

  expect(await screen.findByText(/Đơn vừa thay đổi/)).toBeInTheDocument();
  expect(screen.getByText(shown)).toBeInTheDocument();
  expect(cancel).not.toHaveBeenCalled();
  // By its code only: the filters of the page could hide the booking.
  expect(list).toHaveBeenCalledWith({ page: 1, limit: 100, search: "SHB-07" });
  expect(screen.getByLabelText("Lý do hủy")).toHaveValue("Mất điện");

  await waitFor(() => expect(screen.getByLabelText("Lý do hủy")).toBeEnabled());
  submit();
  await waitFor(() => expect(cancel).toHaveBeenCalledTimes(1));
});

it("cannot cancel a booking that ended meanwhile", async () => {
  open();
  list.mockResolvedValue(listOf([bookingOf({ status: 4 })]));
  type("Mất điện");
  submit();
  expect(await screen.findByText(/“Hoàn tất”, không còn hủy được/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^Hủy đơn/ })).toBeDisabled();
  expect(cancel).not.toHaveBeenCalled();
});

it("sends nothing when the booking cannot be read again, even once online", async () => {
  open();
  onlineManager.setOnline(false);
  list.mockRejectedValue(new Error("Network Error"));
  type("Mất điện");
  submit();
  expect(await screen.findByText(/chưa gửi gì/)).toBeInTheDocument();
  list.mockResolvedValue(listOf([bookingOf()]));
  act(() => onlineManager.setOnline(true));
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(cancel).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Lý do hủy")).toHaveValue("Mất điện");
});

it.each([
  ["a refusal", refusal("Đơn đã được chốt"), "Đơn đã được chốt"],
  ["a lost answer", new Error("timeout"), /^Chưa rõ kết quả/],
])("keeps the reason after %s", async (_, error, shown) => {
  cancel.mockRejectedValue(error);
  open();
  type("Mất điện");
  submit();
  expect(await screen.findByText(shown)).toBeInTheDocument();
  expect(screen.getByLabelText("Lý do hủy")).toHaveValue("Mất điện");
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(onDone).not.toHaveBeenCalled();
});

it("does not claim that nothing was sent after a lost answer", async () => {
  cancel.mockRejectedValue(new Error("timeout"));
  open();
  type("Mất điện");
  submit();
  await screen.findByText(/^Chưa rõ kết quả/);
  list.mockResolvedValue(listOf([bookingOf({ status: 3 })]));
  await waitFor(() => expect(screen.getByLabelText("Lý do hủy")).toBeEnabled());
  submit();
  expect(await screen.findByText(/“Đã hủy”.*lần gửi trước của bạn đã được thực hiện/)).toBeInTheDocument();
  expect(screen.queryByText(/Chưa gửi gì/)).toBeNull();
  expect(cancel).toHaveBeenCalledTimes(1);
});
