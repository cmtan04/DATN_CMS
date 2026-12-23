import { expect, it } from "vitest";
import {
  toRecordStatus,
  toStatusBreakdown,
  toTrendSeries,
} from "./liveBooking";
import { formatAxisMoney } from "./status";

it("keeps past days only and labels days and months", () => {
  const point = { revenue: 5, bookings: 2, occupancyRate: 10 };
  expect(
    toTrendSeries(
      [
        { date: "2026-12-22", ...point },
        { date: "2026-12-23", ...point },
        { date: "2026-12-24", ...point },
      ],
      "2026-12-23",
    ),
  ).toEqual([
    { date: "22-12", revenue: 5, bookings: 2, occupancy: 10 },
    { date: "23-12", revenue: 5, bookings: 2, occupancy: 10 },
  ]);
  expect(
    toTrendSeries(
      [
        { date: "2026-12", ...point },
        { date: "2027-01", ...point },
      ],
      "2026-12-23",
    ).map(({ date }) => date),
  ).toEqual(["12-2026"]);
});

it("merges unpaid statuses and hides empty ones", () => {
  expect(
    toStatusBreakdown({
      created: 1,
      pending_payment: 2,
      confirmed: 0,
      cancelled: 0,
      completed: 0,
      checked_in: 0,
      no_show: 1,
    }),
  ).toEqual([
    { status: "pending", label: "Chờ xử lý", value: 3 },
    { status: "no_show", label: "Không đến", value: 1 },
  ]);
  expect(toRecordStatus(6)).toBe("no_show");
});

it("keeps axis labels short for small and large amounts", () => {
  expect([0, 4, 37500, 26_000_000, -1_500_000].map(formatAxisMoney)).toEqual([
    "0",
    "4đ",
    "37.5k",
    "26tr",
    "-1.5tr",
  ]);
});
