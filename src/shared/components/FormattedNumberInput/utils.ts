export function formatDotNumber(
  value: string | number | undefined | null,
): string {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  const raw = String(value);
  const isNegative = raw.startsWith("-");
  const digits = raw.replace(/[^\d]/g, "");

  if (!digits) {
    return isNegative ? "-" : "";
  }

  const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return isNegative ? `-${formatted}` : formatted;
}

export function parseDotNumber(displayValue: string | undefined): number {
  if (!displayValue) {
    return "" as unknown as number;
  }

  const isNegative = displayValue.trim().startsWith("-");
  const digits = displayValue.replace(/[^\d]/g, "");

  if (!digits) {
    return "" as unknown as number;
  }

  return Number(isNegative ? `-${digits}` : digits);
}
