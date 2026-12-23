import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { refusal } from "../../../transfers/testUtils";
import { bookingsApi, type AdminBookingRow } from "../../api";
import { bookingOf, listOf, renderAdmin } from "../../testUtils";
import { DecisionModal } from ".";

const onDone = vi.fn();
const onCancelBooking = vi.fn();
const decide = vi.spyOn(bookingsApi, "decide");
const list = vi.spyOn(bookingsApi, "list");

const disputed = (over: Partial<AdminBookingRow> = {}) =>
  bookingOf({
    status: 6,
    noShowState: "DISPUTED",
    noShowReportedByOwner: true,
    arrivalNote: "Lễ tân nói hết phòng",
    ...over,
  });
const open = (over: Partial<AdminBookingRow> = {}) => {
  list.mockResolvedValue(listOf([disputed(over)]));
  renderAdmin(
    <DecisionModal
      booking={disputed(over)}
      onCancelBooking={onCancelBooking}
      onClose={vi.fn()}
      onDone={onDone}
    />,
  );
};
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Gửi kết luận" }));
const note = () => screen.getByLabelText("Ghi chú");

beforeEach(() => {
  vi.clearAllMocks();
  decide.mockResolvedValue();
});

it("chooses nothing itself and needs a note", async () => {
  open();
  expect(screen.getByText("Lễ tân nói hết phòng")).toBeInTheDocument();
  for (const radio of screen.getAllByRole("radio")) expect(radio).not.toBeChecked();
  submit();
  expect(await screen.findByText("Vui lòng chọn kết luận.")).toBeInTheDocument();
  expect(await screen.findByText("Vui lòng nhập ghi chú.")).toBeInTheDocument();
  expect(decide).not.toHaveBeenCalled();
});

it("tells both sides' money for each choice", () => {
  open();
  expect(screen.getByText(/Không hoàn cọc cho khách, không chia cọc/)).toBeInTheDocument();
  // Half of 300.001, rounded down as the API does.
  expect(screen.getByText(/một nửa cọc \(150\.000/)).toBeInTheDocument();
});

it("promises the owner nothing when the system closed the booking", () => {
  open({ noShowReportedByOwner: false });
  expect(screen.getByText(/Chủ cơ sở không báo nên không được chia/)).toBeInTheDocument();
  expect(screen.queryByText(/một nửa cọc/)).toBeNull();
});

it.each([
  [/Khách đã đến ở/, true],
  [/Khách không đến/, false],
])("sends %s", async (choice, guestStayed) => {
  open();
  fireEvent.click(screen.getByRole("radio", { name: choice }));
  fireEvent.change(note(), { target: { value: " Đã xem camera " } });
  submit();
  await waitFor(() => expect(onDone).toHaveBeenCalled());
  expect(decide.mock.calls).toEqual([[7, { guestStayed, note: "Đã xem camera" }]]);
});

it("sends nothing when another admin decided first, and keeps input on a refusal", async () => {
  open();
  fireEvent.click(screen.getByRole("radio", { name: /Khách không đến/ }));
  fireEvent.change(note(), { target: { value: "Đã xem camera" } });
  decide.mockRejectedValueOnce(refusal("Tranh chấp đã có kết luận"));
  submit();
  expect(await screen.findByText("Tranh chấp đã có kết luận")).toBeInTheDocument();
  expect(note()).toHaveValue("Đã xem camera");

  list.mockResolvedValue(listOf([disputed({ noShowState: "CLOSED" })]));
  await waitFor(() => expect(note()).toBeEnabled());
  submit();
  expect(await screen.findByText(/không còn kết luận được/)).toBeInTheDocument();
  expect(decide).toHaveBeenCalledTimes(1);
});

it("offers to cancel with a full refund instead", () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: "Hủy đơn để hoàn 100% cọc" }));
  expect(onCancelBooking).toHaveBeenCalled();
});
