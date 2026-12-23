import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@app/providers";
import { axiosClient } from "@shared/services";
import { OwnerReportsPage } from ".";

vi.mock("@modules/auth/hooks", () => ({ useAuth: () => ({ user: { id: 2 } }) }));

const report = {
  items: [],
  totalBookings: 0,
  totalRevenue: 0,
  statusCounts: {
    created: 0, pending_payment: 0, confirmed: 0, cancelled: 0,
    completed: 0, checked_in: 0, no_show: 0,
  },
  series: [],
  recentCustomers: [],
};
const place = (id: number, name: string) => ({ id, name, area: 20 });
const period = { fromDate: "2026-11-01", toDate: "2026-11-30" };

let get: ReturnType<typeof vi.spyOn>;
let placesFail: boolean;
const asked = (path: string) =>
  get.mock.calls
    .filter(([url]: unknown[]) => url === path)
    .map(([, config]: unknown[]) => (config as { params: object }).params);

const open = (extra = "") => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <App>
          <MemoryRouter
            initialEntries={[`/owner/reports?fromDate=2026-11-01&toDate=2026-11-30${extra}`]}
          >
            <OwnerReportsPage />
          </MemoryRouter>
        </App>
      </ThemeProvider>
    </QueryClientProvider>,
  );
};
const places = () => screen.getByRole("combobox", { name: "Địa điểm" });

beforeEach(() => {
  vi.restoreAllMocks();
  placesFail = false;
  get = vi.spyOn(axiosClient, "get").mockImplementation((async (url: string) => {
    if (url === "/owner/reports/revenue") return { data: report };
    if (url === "/owner/reports/export") return { data: new Blob(["csv"]) };
    if (placesFail) throw new Error("Network Error");
    return {
      data: {
        data: [place(1, "Nhà A"), place(2, "Nhà B")],
        meta: { page: 1, limit: 100, total: 2, totalPages: 1 },
      },
    };
  }) as never);
});

describe("OwnerReportsPage", () => {
  it("narrows the report and the file to one place, and back", async () => {
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
    open();
    await waitFor(() => expect(asked("/owner/reports/revenue")).toEqual([period]));

    fireEvent.mouseDown(places());
    fireEvent.click(await screen.findByTitle("Nhà B"));
    await waitFor(() =>
      expect(asked("/owner/reports/revenue").at(-1)).toEqual({ ...period, locationId: 2 }),
    );

    fireEvent.click(screen.getByRole("button", { name: /Xuất báo cáo CSV/ }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(asked("/owner/reports/export")).toEqual([
      { ...period, locationId: 2, format: "csv" },
    ]);
    expect((click.mock.instances[0] as unknown as HTMLAnchorElement).download).toBe(
      "owner-revenue-report_2026-11-01_2026-11-30.csv",
    );

    // The keyboard is enough to see all places again.
    fireEvent.change(places(), { target: { value: "không có" } });
    await screen.findByText("Không có địa điểm phù hợp");
    fireEvent.change(places(), { target: { value: "Tất cả" } });
    fireEvent.keyDown(places(), { key: "Enter", code: "Enter", keyCode: 13 });
    await waitFor(() => expect(asked("/owner/reports/revenue").at(-1)).toEqual(period));
    expect(screen.getByPlaceholderText("Từ ngày")).toHaveValue("01/11/2026");
  });

  it("still shows the report when the places cannot be loaded", async () => {
    placesFail = true;
    open("&locationId=9");
    expect(await screen.findByText("Tổng doanh thu")).toBeVisible();
    expect(screen.getByText("Địa điểm #9")).toBeVisible();
  });
});
