import { DatePicker } from "antd";
import locale from "antd/es/date-picker/locale/vi_VN";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/vi";
import { useMemo } from "react";
import { MAX_REPORT_DAYS, type ReportPeriod } from "@shared/hooks/useReportFilter";
import "./styles.scss";

interface ReportPeriodPickerProps extends ReportPeriod {
  onChange: (period: ReportPeriod) => void;
}

const quickPeriods = (today: Dayjs): Array<{ label: string; value: [Dayjs, Dayjs] }> => {
  const month = today.startOf("month");
  const lastMonth = month.subtract(1, "month");
  return [
    // Vietnamese weeks start on Monday.
    { label: "Tuần này", value: [today.locale("vi").startOf("week"), today] },
    { label: "Tháng này", value: [month, today] },
    { label: "Tháng trước", value: [lastMonth, lastMonth.endOf("month")] },
    { label: "Quý này", value: [month.subtract(month.month() % 3, "month"), today] },
    { label: "Năm nay", value: [today.startOf("year"), today] },
  ];
};

export function ReportPeriodPicker({ fromDate, toDate, onChange }: ReportPeriodPickerProps) {
  const today = dayjs();
  // A new array would make the picker drop a choice that is half made.
  const value = useMemo<[Dayjs, Dayjs]>(
    () => [dayjs(fromDate), dayjs(toDate)],
    [fromDate, toDate],
  );
  return (
    <div role="group" aria-label="Kỳ báo cáo" className="report-period-picker">
      <DatePicker.RangePicker
        locale={locale}
        format="DD/MM/YYYY"
        placeholder={["Từ ngày", "Đến ngày"]}
        allowClear={false}
        presets={quickPeriods(today)}
        maxDate={today}
        disabledDate={(day, { from }) =>
          Boolean(
            from &&
              Math.abs(day.startOf("day").diff(from.startOf("day"), "day")) >=
                MAX_REPORT_DAYS,
          )
        }
        value={value}
        onChange={(days) => {
          if (!days?.[0] || !days[1]) return;
          onChange({
            fromDate: days[0].format("YYYY-MM-DD"),
            toDate: days[1].format("YYYY-MM-DD"),
          });
        }}
        classNames={{ popup: { root: "report-period-picker__popup" } }}
      />
    </div>
  );
}
