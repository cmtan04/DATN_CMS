import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useSearchParams } from "react-router-dom";
import { describe, expect, it } from "vitest";
import type { SectionToolbarConfig } from "@shared/types";
import { useKeepPageInRange, useListParams } from "./useListParams";

const config: SectionToolbarConfig = {
  filters: [{ key: "status", placeholder: "Trạng thái", options: [] }],
  sortOptions: [
    { label: "Mới", value: "date_DESC", sortBy: "date", sortOrder: "DESC" },
    { label: "Tiền", value: "amount_ASC", sortBy: "amount", sortOrder: "ASC" },
  ],
  defaultSort: { sortBy: "date", sortOrder: "DESC" },
};

const render = (url: string, totalPages?: number) =>
  renderHook(
    () => {
      const list = useListParams(config, 50);
      useKeepPageInRange(list, totalPages);
      return { list, url: useSearchParams()[0].toString() };
    },
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
      ),
    },
  ).result;

describe("useListParams", () => {
  it("reads the list state from the URL", () => {
    const { list } = render(
      "/x?page=3&limit=20&search=%20an%20&status=MANUAL&sortBy=amount&sortOrder=ASC",
    ).current;
    expect(list).toMatchObject({
      page: 3,
      limit: 20,
      keyword: "an",
      sortBy: "amount",
      sortOrder: "ASC",
      filterValues: { status: "MANUAL" },
    });
  });

  it("replaces values the API would refuse", () => {
    expect(
      render("/x?page=-1&limit=5000&sortBy=password&sortOrder=ASC").current.list,
    ).toMatchObject({ page: 1, limit: 50, sortBy: "date", sortOrder: "DESC" });
    expect(render("/x?page=1.5&limit=abc").current.list).toMatchObject({
      page: 1,
      limit: 10,
    });
  });

  it("ignores a filter value that is not one of its options", () => {
    const known: SectionToolbarConfig = {
      ...config,
      filters: [
        { key: "status", placeholder: "", options: [{ value: "PAID", label: "Đã nhận" }] },
        { key: "locationId", placeholder: "", options: [] },
      ],
    };
    const read = (url: string) =>
      renderHook(() => useListParams(known).filterValues, {
        wrapper: ({ children }: { children: ReactNode }) => (
          <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
        ),
      }).result.current;
    expect(read("/x?status=FAILED&locationId=7")).toEqual({
      status: undefined,
      locationId: "7",
    });
    expect(read("/x?status=PAID").status).toBe("PAID");
  });

  it("returns to page 1 when the search, a filter, the sort or the page size changes", () => {
    const changes: Array<[(list: ReturnType<typeof useListParams>) => void, string]> = [
      [(list) => list.onSearchChange(" b "), "search=b"],
      [(list) => list.onFilterChange("status", "FAILED"), "status=FAILED"],
      [(list) => list.onSortChange("amount", "ASC"), "sortBy=amount&sortOrder=ASC"],
      [(list) => list.onTableChange({ current: 4, pageSize: 20 }), "limit=20"],
    ];
    for (const [change, expected] of changes) {
      const result = render("/x?page=4");
      act(() => change(result.current.list));
      expect(result.current.url).toBe(expected);
    }
  });

  it("clears an emptied search and filter", () => {
    const result = render("/x?search=a&status=FAILED");
    act(() => result.current.list.onSearchChange(""));
    act(() => result.current.list.onFilterChange("status", undefined));
    expect(result.current.url).toBe("");
  });

  it("returns to the last page with rows", () => {
    expect(render("/x?page=4", 2).current.list.page).toBe(2);
    expect(render("/x?page=4", 0).current.list.page).toBe(1);
    expect(render("/x?page=4").current.list.page).toBe(4);
  });
});
