import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { renderAdmin } from "../../../bookings/testUtils";
import { refusal } from "../../../transfers/testUtils";
import { ownerApi } from "../../api";
import type { AdminOwner } from "../../types";
import { AdminOwnersPage } from ".";

const list = vi.spyOn(ownerApi, "listOwners");
const preview = vi.spyOn(ownerApi, "previewRevocation");
const revoke = vi.spyOn(ownerApi, "revokeOwner");
const update = vi.spyOn(ownerApi, "updateOwnerStatus");

const none = { count: 0, amount: 0 };
const ownerOf = (id: number, fullName: string, userRole: number, ownerRequestStatus: number): AdminOwner => ({
  id,
  email: `chu${id}@example.test`,
  userRole,
  ownerRequestStatus,
  profile: { fullName, phoneNumber: "0900000009" },
  updatedAt: "2026-12-20T03:00:00.000Z",
});
let owners: AdminOwner[];
let totalPages: number;

const row = (name: RegExp) => screen.findByRole("row", { name });
/** By title: antd gives every dialog the same id in tests, so names clash. */
const dialogOf = async (title: string) =>
  (await screen.findByText(title)).closest<HTMLElement>('[role="dialog"]')!;
const openProfile = async (name: RegExp) => {
  fireEvent.click(within(await row(name)).getByLabelText("Xem hồ sơ"));
  return dialogOf("Hồ sơ chủ phòng");
};
const profileIsClosed = () =>
  waitFor(() => expect(document.querySelector(".ant-drawer-open")).toBeNull());

beforeEach(() => {
  vi.clearAllMocks();
  owners = [
    ownerOf(1, "Đã Duyệt", 1, 2),
    ownerOf(2, "Chờ Duyệt", 2, 1),
    ownerOf(3, "Từ Chối", 2, 3),
    ownerOf(4, "Mất Vai Trò", 2, 2),
  ];
  totalPages = 1;
  list.mockReset().mockImplementation(async (params) => ({
    data: owners,
    meta: { page: params?.page ?? 1, limit: 10, total: owners.length, totalPages },
  }));
  preview.mockReset().mockResolvedValue({
    canRevoke: true,
    openBookings: 0,
    processingPayouts: none,
    payablePayouts: none,
    payoutsWithoutAccount: none,
    activeLocations: 1,
  });
  revoke.mockReset().mockImplementation(async (id) => {
    owners = owners.filter((owner) => String(owner.id) !== id);
    return { id: Number(id), userRole: 2, hiddenLocations: 1 };
  });
  update.mockReset().mockImplementation(async (id) => ownerOf(Number(id), "Chờ Duyệt", 1, 2));
});

it("offers the removal for approved owners only", async () => {
  renderAdmin(<AdminOwnersPage />);
  expect(within(await row(/Đã Duyệt/)).getByLabelText("Gỡ vai trò")).toBeInTheDocument();
  for (const name of [/Chờ Duyệt/, /Từ Chối/, /Mất Vai Trò/]) {
    expect(within(await row(name)).queryByLabelText("Gỡ vai trò")).toBeNull();
  }
  const profile = await openProfile(/Mất Vai Trò/);
  expect(within(profile).queryByRole("button", { name: /Gỡ vai trò/ })).toBeNull();
});

it("removes the role from the profile, which closes with it", async () => {
  renderAdmin(<AdminOwnersPage />);
  const profile = await openProfile(/Đã Duyệt/);
  fireEvent.click(within(profile).getByRole("button", { name: /Gỡ vai trò/ }));
  const dialog = await dialogOf("Gỡ vai trò chủ phòng");
  fireEvent.change(await within(dialog).findByLabelText("Lý do"), { target: { value: "Vi phạm" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Gỡ vai trò" }));
  await profileIsClosed();
  expect(revoke).toHaveBeenCalledWith("1", "Vi phạm");
  await waitFor(() => expect(screen.queryByRole("row", { name: /Đã Duyệt/ })).toBeNull());
});

it("offers the removal in the profile right after approving there", async () => {
  renderAdmin(<AdminOwnersPage />);
  const profile = await openProfile(/Chờ Duyệt/);
  fireEvent.click(within(profile).getByRole("button", { name: /Duyệt/ }));
  const confirm = await screen.findByText(/Xác nhận cấp quyền chủ phòng/);
  fireEvent.click(
    within(confirm.closest<HTMLElement>('[role="dialog"]')!).getByRole("button", { name: "Duyệt" }),
  );
  expect(await within(profile).findByRole("button", { name: /Gỡ vai trò/ })).toBeInTheDocument();
  expect(update).toHaveBeenCalledWith("2", "approved", undefined);
});

it("closes the profile of someone who is no longer an owner", async () => {
  preview.mockRejectedValue(refusal("Tài khoản này không phải Chủ cơ sở", 400));
  renderAdmin(<AdminOwnersPage />);
  const profile = await openProfile(/Đã Duyệt/);
  fireEvent.click(within(profile).getByRole("button", { name: /Gỡ vai trò/ }));
  await screen.findByText("Tài khoản này không phải Chủ cơ sở");
  await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  fireEvent.click(screen.getByRole("button", { name: "Quay lại" }));
  await profileIsClosed();
});

it("goes back to the last page that has rows", async () => {
  totalPages = 2;
  renderAdmin(<AdminOwnersPage />, "/admin/owners?page=3");
  await waitFor(() => expect(list.mock.lastCall?.[0]).toMatchObject({ page: 2 }));
});
