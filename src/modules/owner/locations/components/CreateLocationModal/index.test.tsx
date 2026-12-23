import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App as AntdApp } from "antd";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocationRecord } from "@shared/types";
import { locationsApi } from "../../api";
import { CreateLocationModal } from "./index";

const record: LocationRecord = {
  id: "5",
  title: "Phòng họp",
  subtitle: "",
  owner: "",
  status: "active",
  amount: 150000,
  hourlyPrice: 150000,
  nightlyPrice: null,
  minHours: 1,
  area: 20,
  quantity: 1,
  locationTypeId: 1,
  date: "2026-12-01T00:00:00.000Z",
};

const renderModal = (changes: Partial<LocationRecord> = {}) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AntdApp>
        <CreateLocationModal
          open
          record={{ ...record, ...changes }}
          onClose={vi.fn()}
        />
      </AntdApp>
    </QueryClientProvider>,
  );

const nightly = () =>
  screen.findByLabelText<HTMLInputElement>("Đơn giá theo đêm (VND)");

describe("CreateLocationModal, editing prices", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(locationsApi, "getLocationTypes").mockResolvedValue([
      { id: 1, name: "Phòng họp" },
    ] as never);
    vi.spyOn(locationsApi, "getServices").mockResolvedValue([]);
  });

  it("keeps an hourly-only place hourly-only when saved untouched", async () => {
    const update = vi
      .spyOn(locationsApi, "updateLocation")
      .mockResolvedValue({} as never);
    renderModal();
    expect(await nightly()).toBeDisabled();
    expect(await nightly()).toHaveValue("");

    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    await waitFor(() => expect(update).toHaveBeenCalled());
    expect(update.mock.calls[0]).toContainEqual(
      expect.objectContaining({
        price: 150000,
        hourlyPrice: 150000,
        nightlyPrice: null,
      }),
    );
  });

  it("still offers the old single price as the nightly price", async () => {
    renderModal({ amount: 800000, hourlyPrice: null });
    expect(await nightly()).toBeEnabled();
    expect((await nightly()).value.replace(/\D/g, "")).toBe("800000");
  });
});
