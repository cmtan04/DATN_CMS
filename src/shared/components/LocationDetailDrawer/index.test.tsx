import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { LocationRecord } from "@shared/types";
import { LocationDetailDrawer } from "./index";

const record = {
  id: "5",
  title: "Phòng họp",
  subtitle: "",
  owner: "",
  status: "active",
  amount: 150000,
  hourlyPrice: 150000,
  nightlyPrice: null,
  date: "2026-12-01T00:00:00.000Z",
} as LocationRecord;

it("headlines the hourly price of an hourly-only place as hourly", () => {
  const { rerender } = render(
    <LocationDetailDrawer open record={record} onClose={vi.fn()} />,
  );
  expect(screen.getByText("Giá thuê / giờ")).toBeInTheDocument();
  expect(screen.queryByText("Giá thuê / đêm")).toBeNull();

  rerender(
    <LocationDetailDrawer
      open
      record={{ ...record, amount: 800000, hourlyPrice: null }}
      onClose={vi.fn()}
    />,
  );
  expect(screen.getByText("Giá thuê / đêm")).toBeInTheDocument();
});
