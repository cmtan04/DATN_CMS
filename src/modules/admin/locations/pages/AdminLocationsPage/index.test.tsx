import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { renderAdmin } from "../../../bookings/testUtils";
import { AdminLocationsPage } from ".";

const get = vi.spyOn(axiosClient, "get");
const patch = vi.spyOn(axiosClient, "patch");

const show = (rows: object[]) =>
  get.mockImplementation(async (url) => ({
    data: String(url).includes("location-types")
      ? []
      : { data: rows, meta: { page: 1, limit: 5, total: rows.length, totalPages: 1 } },
  }));

const locked = {
  id: 1,
  name: "Nhà A",
  isActive: false,
  isLocked: true,
  price: 1,
  createdAt: "2026-12-20T03:00:00.000Z",
};

beforeEach(() => vi.clearAllMocks());

it("unlocks once, then says that the open details are out of date", async () => {
  show([locked]);
  let finish: (value: object) => void = () => undefined;
  patch.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
  renderAdmin(<AdminLocationsPage />, "/admin/locations?status=locked");

  const row = await screen.findByRole("row", { name: /Nhà A/ });
  fireEvent.click(within(row).getAllByRole("button")[0]);
  const drawer = await screen.findByRole("dialog");
  expect(within(drawer).queryByText(/có thể đã cũ/)).toBeNull();
  fireEvent.click(within(drawer).getByRole("button", { name: /Mở khóa/ }));
  const confirm = (await screen.findAllByText("Mở khóa địa điểm"))
    .map((title) => title.closest<HTMLElement>(".ant-modal"))
    .find(Boolean)!;
  fireEvent.click(within(confirm).getByRole("button", { name: "Mở khóa" }));
  await waitFor(() => expect(within(confirm).getByRole("button", { name: "Hủy" })).toBeDisabled());

  show([]); // It is no longer among the locked ones.
  finish({ data: {} });
  expect(await within(drawer).findByText(/có thể đã cũ/)).toBeInTheDocument();
  expect(within(drawer).getByRole("button", { name: /Mở khóa/ })).toBeDisabled();
  expect(patch).toHaveBeenCalledTimes(1);
});

it("does not offer to unlock again before the list is read after a lost answer", async () => {
  show([locked]);
  patch.mockRejectedValue(new Error("timeout"));
  renderAdmin(<AdminLocationsPage />, "/admin/locations");
  const row = await screen.findByRole("row", { name: /Nhà A/ });
  const unlock = within(row).getByRole("button", { name: "Mở khóa địa điểm" });
  expect(unlock).toBeEnabled();
  fireEvent.click(unlock);
  get.mockReturnValue(new Promise(() => undefined));
  fireEvent.click(await screen.findByRole("button", { name: "Mở khóa" }));
  expect(await screen.findByText(/^Chưa rõ kết quả/)).toBeInTheDocument();
  await waitFor(() => expect(unlock).toBeDisabled());
  expect(patch).toHaveBeenCalledTimes(1);
});
