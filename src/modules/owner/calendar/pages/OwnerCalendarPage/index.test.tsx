import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import dayjs from "dayjs";
import { beforeEach, expect, it, vi } from "vitest";
import { OwnerCalendarPage } from "./index";

const getMock = vi.fn();

vi.mock("@shared/services", () => ({
  axiosClient: { get: (...args: unknown[]) => getMock(...args) },
  cmsMockService: {},
}));
vi.mock("@shared/services/mock/mockConfig", () => ({
  isMockModeEnabled: () => false,
}));
vi.mock("@modules/auth/hooks", () => ({ useAuth: () => ({ user: null }) }));

const iso = (date: dayjs.Dayjs) => date.format("YYYY-MM-DD");
const renderPage = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <OwnerCalendarPage />
    </QueryClientProvider>,
  );
const openCell = (container: HTMLElement, date: dayjs.Dayjs) =>
  fireEvent.click(container.querySelector(`td[title="${iso(date)}"]`)!);

// The grid always has six weeks, so it shows the first days of next month.
const nextMonth = dayjs().add(1, "month").startOf("month");

beforeEach(() => {
  getMock.mockReset();
});

it("loads every day of the month on screen, and the next month when opened", async () => {
  const stay = nextMonth.add(20, "day");
  getMock.mockImplementation(
    async (_url: string, { params }: { params: { fromDate: string; toDate: string } }) => ({
      data: {
        locations: [{ id: 1, name: "Villa" }],
        bookings:
          params.fromDate <= iso(stay) && params.toDate >= iso(stay)
            ? [
                {
                  id: 1,
                  bookingCode: "BK-NEXT",
                  locationId: 1,
                  bookingType: "NIGHTLY",
                  startDate: iso(stay),
                  endDate: iso(stay.add(1, "day")),
                  roomNumber: 1,
                  status: 2,
                },
              ]
            : [],
      },
    }),
  );
  const { container } = renderPage();
  const cells = [...container.querySelectorAll("td[title]")].map(
    (cell) => cell.getAttribute("title")!,
  );
  await waitFor(() => expect(getMock).toHaveBeenCalledTimes(1));
  const { params } = getMock.mock.calls[0][1];
  expect(params.fromDate <= cells[0]).toBe(true);
  expect(params.toDate >= cells.at(-1)!).toBe(true);

  openCell(container, nextMonth);
  expect((await screen.findAllByText("BK-NEXT - Villa")).length).toBeGreaterThan(0);
});

it("keeps the calendar usable when one month fails to load", async () => {
  getMock.mockRejectedValue(new Error("network"));
  const { container } = renderPage();
  expect(
    await screen.findByText("Không thể tải dữ liệu lịch đặt phòng."),
  ).toBeInTheDocument();
  openCell(container, nextMonth);
  await waitFor(() => expect(getMock).toHaveBeenCalledTimes(2));
  // A failed load is not an empty day.
  expect(screen.queryByText(/Không có đơn đặt chỗ nào/)).toBeNull();
});
