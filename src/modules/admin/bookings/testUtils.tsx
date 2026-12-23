import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { App } from "antd";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import type { AdminBookingRow } from "./api";

export const bookingOf = (over: Partial<AdminBookingRow> = {}): AdminBookingRow => ({
  id: 7,
  bookingCode: "SHB-07",
  bookingType: "HOURLY",
  createdAt: "2026-12-20T03:00:00.000Z",
  status: 2,
  noShowState: null,
  noShowAt: null,
  noShowReportedByOwner: false,
  arrivalNote: null,
  cancelReason: null,
  cancelledByAdmin: false,
  startDate: "2026-12-25",
  endDate: "2026-12-25",
  startTime: "2026-12-25T03:00:00.000Z",
  endTime: "2026-12-25T06:00:00.000Z",
  totalAmount: 1_000_000,
  depositAmount: 300_001,
  location: { id: 3, name: "Nhà A" },
  guest: { id: 5, fullName: "Lê Khách", email: "khach@example.test", phone: "0900000005" },
  owner: { id: 2, fullName: "Trần Chủ", reportedNoShowCount: 3, finishedCount: 40 },
  ...over,
});

export const listOf = (data: AdminBookingRow[], disputedCount = 0) => ({
  data,
  meta: { page: 1, limit: 10, total: data.length, totalPages: 1, disputedCount },
});

export const renderAdmin = (ui: ReactElement, url = "/") =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App>
        <MemoryRouter initialEntries={[url]}>{ui}</MemoryRouter>
      </App>
    </QueryClientProvider>,
  );
