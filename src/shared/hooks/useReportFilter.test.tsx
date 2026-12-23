import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useSearchParams } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useReportFilter } from "./useReportFilter";

const open = (query: string) =>
  renderHook(
    () => ({ ...useReportFilter(), url: useSearchParams()[0].toString() }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[`/reports?${query}`]}>{children}</MemoryRouter>
      ),
    },
  ).result;
const thisMonth = { fromDate: "2026-12-01", toDate: "2026-12-23" };

describe("useReportFilter", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 23, 9), toFake: ["Date"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts with this month up to today", () => {
    expect(open("").current.filter).toEqual({ ...thisMonth, locationId: undefined });
  });

  it("reads the filter from the URL", () => {
    expect(
      open("fromDate=2025-12-23&toDate=2026-12-23&locationId=7").current.filter,
    ).toEqual({ fromDate: "2025-12-23", toDate: "2026-12-23", locationId: 7 });
  });

  it.each([
    ["one day missing", "fromDate=2026-11-01"],
    ["not a date", "fromDate=abc&toDate=2026-12-01"],
    ["a day that does not exist", "fromDate=2026-02-30&toDate=2026-03-10"],
    ["the wrong order", "fromDate=2026-11-02&toDate=2026-11-01"],
    ["a future day", "fromDate=2026-12-01&toDate=2026-12-24"],
    ["367 days", "fromDate=2025-12-22&toDate=2026-12-23"],
  ])("falls back to this month: %s", (_name, query) => {
    expect(open(`${query}&locationId=7`).current.filter).toEqual({
      ...thisMonth,
      locationId: 7,
    });
  });

  it.each(["0", "-1", "1.5", "abc"])("ignores the place %s", (id) => {
    expect(open(`locationId=${id}`).current.filter.locationId).toBeUndefined();
  });

  it("reads the type and the province from the URL", () => {
    expect(
      open(`locationTypeId=3&province=${encodeURIComponent(" Hà Nội ")}`).current.filter,
    ).toMatchObject({ locationTypeId: 3, province: "Hà Nội" });
  });

  it.each(["0", "-1", "1.5", "abc", "2147483648"])("ignores the type %s", (id) => {
    const { filter } = open(`locationTypeId=${id}&province=x`).current;
    expect(filter).toMatchObject({ locationTypeId: undefined, province: "x" });
  });

  it.each(["", "%20", "x".repeat(256)])("ignores the province '%s'", (name) => {
    const { filter } = open(`province=${name}&locationTypeId=3`).current;
    expect(filter).toMatchObject({ locationTypeId: 3, province: undefined });
  });

  it("changes one part and keeps the others", () => {
    const result = open("fromDate=2026-11-01&toDate=2026-11-30&tab=1");
    act(() => result.current.update({ locationId: 7 }));
    expect(result.current.url).toBe(
      "fromDate=2026-11-01&toDate=2026-11-30&tab=1&locationId=7",
    );
    act(() => result.current.update({ locationId: undefined }));
    expect(result.current.url).toBe("fromDate=2026-11-01&toDate=2026-11-30&tab=1");
  });
});
