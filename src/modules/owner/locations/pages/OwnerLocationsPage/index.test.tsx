import { fireEvent, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { renderAdmin } from "@modules/admin/bookings/testUtils";
import { OwnerLocationsPage } from ".";

const place = (id: number, name: string, changes: object) => ({
  id,
  name,
  price: 1,
  isActive: false,
  isLocked: false,
  createdAt: "2026-12-20T03:00:00.000Z",
  ...changes,
});

it("offers a locked location a request instead of a switch that is always refused", async () => {
  vi.spyOn(axiosClient, "get").mockImplementation(async (url) => {
    const path = String(url);
    if (path.includes("location-types")) return { data: [] };
    if (path === "/owner/location/1")
      return { data: { isLocked: true, lockReason: "Ảnh sai", lockedAt: null, unlockRequest: null } };
    const rows = [place(1, "Nhà khóa", { isLocked: true }), place(2, "Nhà ẩn", {})];
    return { data: { data: rows, meta: { page: 1, limit: 5, total: 2, totalPages: 1 } } };
  });
  renderAdmin(<OwnerLocationsPage />, "/owner/locations");

  const hidden = await screen.findByRole("row", { name: /Nhà ẩn/ });
  expect(within(hidden).queryByRole("button", { name: "Yêu cầu mở khóa" })).toBeNull();
  expect(hidden.querySelector(".anticon-play-circle")).not.toBeNull();

  const row = screen.getByRole("row", { name: /Nhà khóa/ });
  expect(row.querySelector(".anticon-play-circle")).toBeNull();
  fireEvent.click(within(row).getByRole("button", { name: "Yêu cầu mở khóa" }));
  const drawer = await screen.findByRole("dialog");
  expect(await within(drawer).findByText(/Ảnh sai/)).toBeInTheDocument();
  expect(within(drawer).getByLabelText("Lời nhắn cho quản trị viên")).toBeInTheDocument();
  expect(within(drawer).queryByRole("button", { name: /Kích hoạt/ })).toBeNull();
});
