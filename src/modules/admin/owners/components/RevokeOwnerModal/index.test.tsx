import { QueryClient } from "@tanstack/react-query";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { renderAdmin } from "../../../bookings/testUtils";
import { refusal } from "../../../transfers/testUtils";
import { ownerApi } from "../../api";
import type { OwnerLocationRecord } from "../../hooks/useAdminOwnerQueries";
import type { OwnerRevocationPreview } from "../../types";
import { RevokeOwnerModal } from ".";

const onClose = vi.fn();
const onRevoked = vi.fn();
const preview = vi.spyOn(ownerApi, "previewRevocation");
const revoke = vi.spyOn(ownerApi, "revokeOwner");

const invalidate = vi.spyOn(QueryClient.prototype, "invalidateQueries");

const none = { count: 0, amount: 0 };
const free: OwnerRevocationPreview = {
  canRevoke: true,
  openBookings: 0,
  processingPayouts: none,
  payablePayouts: none,
  payoutsWithoutAccount: none,
  activeLocations: 3,
};
const blocked: OwnerRevocationPreview = {
  ...free,
  canRevoke: false,
  openBookings: 2,
  processingPayouts: { count: 1, amount: 150_000 },
  payablePayouts: { count: 4, amount: 900_000 },
};

const open = (changes: Partial<OwnerLocationRecord> = {}) =>
  renderAdmin(
    <RevokeOwnerModal
      owner={
        {
          id: "7",
          title: "Trần Chủ",
          subtitle: "chu@example.test",
          fullName: "Trần Chủ",
          ...changes,
        } as OwnerLocationRecord
      }
      onClose={onClose}
      onRevoked={onRevoked}
    />,
  );
const button = (name: string) => screen.getByRole("button", { name });
const confirm = () => button("Gỡ vai trò");
const type = (value: string) =>
  fireEvent.change(screen.getByLabelText("Lý do"), { target: { value } });
const noConfirm = () => {
  expect(screen.queryByRole("button", { name: "Gỡ vai trò" })).toBeNull();
  expect(screen.queryByLabelText("Lý do")).toBeNull();
};

beforeEach(() => {
  vi.clearAllMocks();
  preview.mockReset().mockResolvedValue(free);
  revoke.mockReset().mockResolvedValue({ id: 7, userRole: 2, hiddenLocations: 3 });
});

it("shows what it does, needs a reason, and sends it once", async () => {
  open();
  expect(await screen.findByText("3 địa điểm đang bật sẽ bị ẩn.")).toBeInTheDocument();
  expect(screen.getByText("Trần Chủ")).toBeInTheDocument();
  expect(screen.getByText("chu@example.test")).toBeInTheDocument();
  expect(screen.getByText(/bị đăng xuất khỏi mọi thiết bị/)).toBeInTheDocument();
  expect(screen.getByText("Gửi cho người này.")).toBeInTheDocument();
  expect(screen.queryByText(/Còn nợ/)).toBeNull();

  expect(screen.getByLabelText("Lý do")).toHaveAttribute("maxlength", "500");
  type("   ");
  fireEvent.click(confirm());
  expect(await screen.findByText("Vui lòng nhập lý do.")).toBeInTheDocument();
  expect(revoke).not.toHaveBeenCalled();

  type(" Vi phạm ");
  fireEvent.click(confirm());
  await waitFor(() => expect(onRevoked).toHaveBeenCalled());
  expect(revoke.mock.calls).toEqual([["7", "Vi phạm"]]);
  expect(await screen.findByText("Đã gỡ vai trò chủ phòng. Đã ẩn 3 địa điểm.")).toBeInTheDocument();
});

it("reads every list the removal changes again", async () => {
  open();
  await screen.findByLabelText("Lý do");
  type("Vi phạm");
  fireEvent.click(confirm());
  await waitFor(() => expect(onRevoked).toHaveBeenCalled());
  await waitFor(() =>
    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
      ["admin-owners"],
      ["admin-users"],
      ["admin-locations"],
      ["admin", "unlock-requests"],
    ]),
  );
});

it("works for an owner without a name or an open place", async () => {
  preview.mockResolvedValue({ ...free, activeLocations: 0 });
  revoke.mockResolvedValue({ id: 7, userRole: 2, hiddenLocations: 0 });
  open({ title: "chu@example.test", fullName: undefined });
  expect(await screen.findByText("Không có địa điểm nào đang bật.")).toBeInTheDocument();
  expect(screen.getAllByText("chu@example.test")).toHaveLength(1);
  type("Vi phạm");
  fireEvent.click(confirm());
  expect(await screen.findByText("Đã gỡ vai trò chủ phòng.")).toBeInTheDocument();
});

it("names the debt that does not block", async () => {
  preview.mockResolvedValue({ ...free, payoutsWithoutAccount: { count: 2, amount: 350_000 } });
  open();
  expect(await screen.findByText(/Còn nợ 2 khoản, tổng 350\.000/)).toBeInTheDocument();
  expect(confirm()).toBeEnabled();
});

it("lists everything that blocks with a way there, and goes on once it is done", async () => {
  preview.mockResolvedValue({ ...blocked, payoutsWithoutAccount: { count: 1, amount: 50_000 } });
  open();
  expect(await screen.findByText("Chưa thể gỡ vai trò")).toBeInTheDocument();
  expect(screen.getByText(/2 đơn chưa kết thúc/)).toBeInTheDocument();
  expect(screen.getByText(/1 khoản chi trả đang chuyển \(150\.000/)).toBeInTheDocument();
  expect(screen.getByText(/4 khoản chi trả chưa trả \(900\.000/)).toBeInTheDocument();
  expect(screen.getByText(/Còn nợ 1 khoản/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Xem đơn" })).toHaveAttribute(
    "href",
    `/admin/bookings?search=${encodeURIComponent("Trần Chủ")}`,
  );
  for (const link of screen.getAllByRole("link", { name: "Xem chi trả" })) {
    expect(link).toHaveAttribute("href", "/admin/payouts");
  }
  noConfirm();

  preview.mockResolvedValue(free);
  fireEvent.click(button("Kiểm tra lại"));
  expect(await screen.findByLabelText("Lý do")).toBeInTheDocument();
  await waitFor(() => expect(confirm()).toBeEnabled());
  expect(screen.queryByText("Chưa thể gỡ vai trò")).toBeNull();
});

it("shows only what is left, and all bookings when the owner has no name", async () => {
  preview.mockResolvedValue({ ...free, canRevoke: false, openBookings: 1 });
  open({ fullName: undefined });
  expect(await screen.findByRole("link", { name: "Xem đơn" })).toHaveAttribute(
    "href",
    "/admin/bookings",
  );
  expect(screen.queryByText(/khoản/)).toBeNull();
});

it("turns to what is left when a booking came in meanwhile", async () => {
  revoke.mockImplementationOnce(async () => {
    preview.mockResolvedValue({ ...free, canRevoke: false, openBookings: 1 });
    throw refusal("Chưa thể gỡ vai trò: còn 1 đơn chưa kết thúc.", 409);
  });
  open();
  await screen.findByLabelText("Lý do");
  type("Vi phạm");
  fireEvent.click(confirm());
  expect(
    await screen.findByText("Chưa thể gỡ vai trò: còn 1 đơn chưa kết thúc."),
  ).toBeInTheDocument();
  expect(await screen.findByRole("link", { name: "Xem đơn" })).toBeInTheDocument();
  noConfirm();
  expect(onRevoked).not.toHaveBeenCalled();
});

it("cannot confirm what it could not read, and reads the list again", async () => {
  preview.mockRejectedValue(refusal("", 500));
  open();
  expect(
    await screen.findByText("Không đọc được thông tin trước khi gỡ."),
  ).toBeInTheDocument();
  noConfirm();
  expect(preview).toHaveBeenCalledTimes(1);
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin-owners", "list"] });

  preview.mockResolvedValue(free);
  fireEvent.click(button("Thử lại"));
  await waitFor(() => expect(confirm()).toBeEnabled());
});

it("does not guess after a lost answer, and finds out it was done", async () => {
  let read!: (error: unknown) => void;
  revoke.mockImplementationOnce(async () => {
    preview.mockReturnValue(new Promise((_, reject) => (read = reject)));
    throw new Error("Network Error");
  });
  open();
  await screen.findByLabelText("Lý do");
  type("Vi phạm");
  fireEvent.click(confirm());
  expect(await screen.findByText(/^Chưa rõ kết quả/)).toBeInTheDocument();
  await waitFor(() => expect(preview).toHaveBeenCalledTimes(2));
  expect(confirm()).toBeDisabled();
  // It may be done already, so an open profile cannot be trusted.
  await waitFor(() => expect(button("Quay lại")).toBeEnabled());
  fireEvent.click(button("Quay lại"));
  expect(onClose).toHaveBeenLastCalledWith(true);

  read(refusal("Tài khoản này không phải Chủ cơ sở", 400));
  expect(await screen.findByText("Tài khoản này không phải Chủ cơ sở")).toBeInTheDocument();
  noConfirm();
  fireEvent.click(button("Quay lại"));
  expect(onClose).toHaveBeenCalledWith(true);
  expect(revoke).toHaveBeenCalledTimes(1);
});

it("sends once and stays open while sending", async () => {
  let finish!: () => void;
  revoke.mockReturnValue(
    new Promise((resolve) => {
      finish = () => resolve({ id: 7, userRole: 2, hiddenLocations: 3 });
    }),
  );
  open();
  await screen.findByLabelText("Lý do");
  type("Vi phạm");
  fireEvent.click(confirm());
  fireEvent.click(confirm());
  await waitFor(() => expect(revoke).toHaveBeenCalled());
  await waitFor(() => expect(button("Quay lại")).toBeDisabled());
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape", keyCode: 27 });
  expect(onClose).not.toHaveBeenCalled();
  finish();
  await waitFor(() => expect(onRevoked).toHaveBeenCalled());
  expect(revoke).toHaveBeenCalledTimes(1);
});

it("closes without marking the owner as gone when nothing went wrong", async () => {
  open();
  await screen.findByLabelText("Lý do");
  fireEvent.click(button("Quay lại"));
  expect(onClose).toHaveBeenCalledWith(false);
});
