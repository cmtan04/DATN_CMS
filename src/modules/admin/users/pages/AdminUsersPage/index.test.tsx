import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { renderAdmin } from "../../../bookings/testUtils";
import { AdminUsersPage } from ".";

vi.mock("@modules/auth", () => ({ useAuth: () => ({ user: { id: 1 } }) }));

const get = vi.spyOn(axiosClient, "get");
const patch = vi.spyOn(axiosClient, "patch");

const userOf = (id: number, fullName: string, status = 0) => ({
  id,
  email: `u${id}@example.test`,
  userRole: 2,
  status,
  createdAt: "2026-12-01T00:00:00.000Z",
  profile: { fullName, phoneNumber: "0900000001", avatarUrl: null },
});
const row = (name: RegExp) => screen.findByRole("row", { name });
// antd gives every dialog the same id in tests, so their names cannot tell them apart.
const lockDialog = async () =>
  (await screen.findByLabelText("Lý do")).closest<HTMLElement>("[role=dialog]")!;
const openLock = async () => {
  renderAdmin(<AdminUsersPage />);
  fireEvent.click(within(await row(/Khách A/)).getByRole("button", { name: "Khóa tài khoản" }));
  return lockDialog();
};
const submitOf = (dialog: HTMLElement) =>
  within(dialog).getByRole("button", { name: /Khóa tài khoản/ });
const lost = new Error("Network Error");

beforeEach(() => {
  vi.clearAllMocks();
  get.mockResolvedValue({
    data: {
      data: [userOf(1, "Quản trị"), userOf(5, "Khách A"), userOf(6, "Khách B", 2)],
      meta: { page: 1, limit: 10, total: 3, totalPages: 1 },
    },
  });
  patch.mockResolvedValue({ data: {} });
});

it("does not lock without a reason", async () => {
  const dialog = await openLock();
  expect(within(dialog).getByLabelText("Lý do")).toHaveAttribute("maxlength", "500");
  fireEvent.click(submitOf(dialog));
  expect(await within(dialog).findByText("Vui lòng nhập lý do.")).toBeInTheDocument();
  fireEvent.change(within(dialog).getByLabelText("Lý do"), { target: { value: "   " } });
  fireEvent.click(submitOf(dialog));
  await waitFor(() => expect(within(dialog).getByLabelText("Lý do")).toBeInvalid());
  expect(patch).not.toHaveBeenCalled();
});

it("locks once with the trimmed reason, and reads the users again", async () => {
  const dialog = await openLock();
  fireEvent.change(within(dialog).getByLabelText("Lý do"), { target: { value: "  Spam " } });
  fireEvent.click(submitOf(dialog));
  fireEvent.click(submitOf(dialog));
  await waitFor(() => expect(screen.queryByLabelText("Lý do")).toBeNull());
  expect(patch.mock.calls).toEqual([["/admin/users/5/status", { status: 2, reason: "Spam" }]]);
  await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
});

it("updates the open profile after a lock", async () => {
  renderAdmin(<AdminUsersPage />);
  fireEvent.click(within(await row(/Khách A/)).getByRole("button", { name: "Xem thông tin" }));
  const profile = await screen.findByRole("dialog");
  fireEvent.click(within(profile).getByRole("button", { name: /Khóa tài khoản/ }));
  fireEvent.change(await screen.findByLabelText("Lý do"), { target: { value: "Spam" } });
  fireEvent.click(submitOf(await lockDialog()));
  expect(
    await within(profile).findByRole("button", { name: /Mở khóa tài khoản/ }),
  ).toBeInTheDocument();
});

it("keeps the reason and closes the profile when the outcome is unknown", async () => {
  patch.mockRejectedValue(lost);
  renderAdmin(<AdminUsersPage />);
  fireEvent.click(within(await row(/Khách A/)).getByRole("button", { name: "Xem thông tin" }));
  const profile = await screen.findByRole("dialog");
  fireEvent.click(within(profile).getByRole("button", { name: /Khóa tài khoản/ }));
  const reason = await screen.findByLabelText("Lý do");
  fireEvent.change(reason, { target: { value: "Spam" } });
  fireEvent.click(submitOf(await lockDialog()));
  expect(await screen.findByText(/Chưa rõ kết quả/)).toBeInTheDocument();
  expect(reason).toHaveValue("Spam");
  expect(patch).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(profile.querySelector(".ant-descriptions")).toBeNull());
  await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
});

it("cannot be closed while the lock is being sent", async () => {
  patch.mockReturnValue(new Promise(() => undefined));
  const dialog = await openLock();
  fireEvent.change(within(dialog).getByLabelText("Lý do"), { target: { value: "Spam" } });
  fireEvent.click(submitOf(dialog));
  await waitFor(() => expect(within(dialog).getByRole("button", { name: "Hủy" })).toBeDisabled());
  fireEvent.keyDown(dialog, { key: "Escape", keyCode: 27 });
  expect(screen.getByLabelText("Lý do")).toHaveValue("Spam");
});

it("does not let an admin lock their own account", async () => {
  renderAdmin(<AdminUsersPage />);
  const own = await row(/Quản trị/);
  expect(within(own).getByRole("button", { name: "Khóa tài khoản" })).toBeDisabled();
});

it.each([
  ["succeeds", () => patch.mockResolvedValue({ data: {} }), /Đã mở khóa/],
  ["is lost", () => patch.mockRejectedValue(lost), /Chưa rõ kết quả/],
])("unlocks after a confirmation: the answer %s", async (_, answer, text) => {
  answer();
  renderAdmin(<AdminUsersPage />);
  fireEvent.click(within(await row(/Khách B/)).getByRole("button", { name: "Mở khóa tài khoản" }));
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByText(/Khách B/)).toBeInTheDocument();
  expect(patch).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole("button", { name: "Mở khóa" }));
  expect(await screen.findByText(text)).toBeInTheDocument();
  expect(patch.mock.calls).toEqual([["/admin/users/6/status", { status: 0 }]]);
  await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
});
