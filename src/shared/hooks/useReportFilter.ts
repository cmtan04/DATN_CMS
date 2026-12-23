import dayjs from "dayjs";
import { useSearchParams } from "react-router-dom";

/** Longer periods are refused by the API. Both ends count. */
export const MAX_REPORT_DAYS = 366;

const DAY = "YYYY-MM-DD";

export interface ReportPeriod {
  /** Both are calendar days, YYYY-MM-DD, and part of the period. */
  fromDate: string;
  toDate: string;
}

export interface ReportFilter extends ReportPeriod {
  locationId?: number;
}

const isPeriod = (fromDate: string | null, toDate: string | null) => {
  const [from, to] = [dayjs(fromDate), dayjs(toDate)];
  return (
    // Also refuses days such as 2026-02-30, which would roll over.
    from.format(DAY) === fromDate &&
    to.format(DAY) === toDate &&
    !from.isAfter(to) &&
    !to.isAfter(dayjs()) &&
    to.diff(from, "day") < MAX_REPORT_DAYS
  );
};

/** Keeps the filter of a report in the URL. Without a valid period: this month. */
export function useReportFilter() {
  const [searchParams, setSearchParams] = useSearchParams();
  const fromDate = searchParams.get("fromDate");
  const toDate = searchParams.get("toDate");
  const locationId = Number(searchParams.get("locationId"));

  const filter: ReportFilter = {
    ...(isPeriod(fromDate, toDate)
      ? { fromDate: fromDate!, toDate: toDate! }
      : {
          fromDate: dayjs().startOf("month").format(DAY),
          toDate: dayjs().format(DAY),
        }),
    locationId: Number.isInteger(locationId) && locationId > 0 ? locationId : undefined,
  };

  const update = (changes: Partial<ReportFilter>) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([key, value]) => {
          if (value === undefined) next.delete(key);
          else next.set(key, String(value));
        });
        return next;
      },
      { replace: true },
    );

  return { filter, update };
}
