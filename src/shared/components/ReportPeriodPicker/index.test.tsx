import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReportPeriodPicker } from ".";

const onChange = vi.fn();
const open = (fromDate = "2026-12-01", toDate = "2026-12-23") => {
  render(<ReportPeriodPicker fromDate={fromDate} toDate={toDate} onChange={onChange} />);
  const start = screen.getByPlaceholderText("Từ ngày");
  fireEvent.mouseDown(start);
  fireEvent.click(start);
};
const cell = (day: string) => document.querySelector(`td[title="${day}"]`)!;

describe("ReportPeriodPicker", () => {
  beforeEach(() => {
    // A Wednesday.
    vi.useFakeTimers({ now: new Date(2026, 11, 23, 9), toFake: ["Date"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the period", () => {
    open();
    expect(screen.getByRole("group", { name: "Kỳ báo cáo" })).toBeVisible();
    expect(screen.getByPlaceholderText("Từ ngày")).toHaveValue("01/12/2026");
    expect(screen.getByPlaceholderText("Đến ngày")).toHaveValue("23/12/2026");
  });

  it.each([
    ["Tuần này", "2026-12-21", "2026-12-23"],
    ["Tháng này", "2026-12-01", "2026-12-23"],
    ["Tháng trước", "2026-11-01", "2026-11-30"],
    ["Quý này", "2026-10-01", "2026-12-23"],
    ["Năm nay", "2026-01-01", "2026-12-23"],
  ])("picks %s", (label, fromDate, toDate) => {
    open("2026-06-01", "2026-06-02");
    fireEvent.click(screen.getByText(label));
    expect(onChange).toHaveBeenCalledWith({ fromDate, toDate });
  });

  it("starts the week on Monday, also on a Sunday", () => {
    vi.setSystemTime(new Date(2026, 11, 27, 9));
    open();
    fireEvent.click(screen.getByText("Tuần này"));
    expect(onChange).toHaveBeenCalledWith({ fromDate: "2026-12-21", toDate: "2026-12-27" });
  });

  it("does not offer days to come", () => {
    open();
    expect(cell("2026-12-23")).not.toHaveClass("ant-picker-cell-disabled");
    expect(cell("2026-12-24")).toHaveClass("ant-picker-cell-disabled");
  });

  it("does not offer more than 366 days", () => {
    open("2024-01-01", "2024-01-02");
    fireEvent.click(cell("2024-01-01"));
    const end = screen.getByPlaceholderText("Đến ngày");
    // 2024 is a leap year: 366 days end on its last day.
    fireEvent.change(end, { target: { value: "01/01/2025" } });
    fireEvent.keyDown(end, { key: "Enter", code: "Enter" });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(end, { target: { value: "31/12/2024" } });
    fireEvent.keyDown(end, { key: "Enter", code: "Enter" });
    expect(onChange).toHaveBeenCalledWith({ fromDate: "2024-01-01", toDate: "2024-12-31" });
  });

  it("keeps a half-made choice when the page renders again", () => {
    const picker = (
      <ReportPeriodPicker fromDate="2026-12-01" toDate="2026-12-23" onChange={onChange} />
    );
    const { rerender } = render(picker);
    const start = screen.getByPlaceholderText("Từ ngày");
    fireEvent.mouseDown(start);
    fireEvent.click(start);
    fireEvent.click(cell("2026-11-05"));
    // A report that arrives now renders the page again.
    rerender(
      <ReportPeriodPicker fromDate="2026-12-01" toDate="2026-12-23" onChange={onChange} />,
    );
    fireEvent.click(cell("2026-11-20"));
    expect(onChange).toHaveBeenCalledWith({ fromDate: "2026-11-05", toDate: "2026-11-20" });
  });
});
