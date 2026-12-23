import { Flex, Select } from "antd";
import { ReportPeriodPicker } from "@shared/components";
import type { AdminReportQuery } from "@shared/hooks";
import { useLocationTypes } from "@modules/admin/locations/hooks";
import { useReportProvinces } from "../../hooks";
import "./styles.scss";

interface AdminReportFilterProps {
  filter: AdminReportQuery;
  onChange: (changes: Partial<AdminReportQuery>) => void;
}

interface Option<Value> {
  value: Value;
  label: string;
  disabled?: boolean;
}

/** `all` first; a choice from a link stays readable when the list lacks it. */
const withAll = <Value,>(
  all: Option<Value>,
  options: Option<Value>[],
  chosen: Option<Value> | undefined,
) => [
  all,
  ...options,
  ...(chosen && !options.some(({ value }) => value === chosen.value) ? [chosen] : []),
];

const FAILED = "Không tải được danh sách";

/** Period, type and province: the same on the dashboard and in the report. */
export function AdminReportFilter({ filter, onChange }: AdminReportFilterProps) {
  const { fromDate, toDate, locationTypeId, province } = filter;
  const typesQuery = useLocationTypes();
  const provincesQuery = useReportProvinces();

  const types = typesQuery.isLoadingError
    ? [{ value: -1, label: FAILED, disabled: true }]
    : (typesQuery.data ?? []).map(({ id, name, isActive }) => ({
        value: id,
        label: isActive === false ? `${name} (ngừng dùng)` : name,
      }));
  const provinces = provincesQuery.isLoadingError
    ? [{ value: FAILED, label: FAILED, disabled: true }]
    : (provincesQuery.data ?? []).map((name) => ({ value: name, label: name }));

  return (
    <Flex wrap gap={12}>
      <ReportPeriodPicker fromDate={fromDate} toDate={toDate} onChange={onChange} />
      <Select
        className="admin-report-filter__select"
        aria-label="Loại hình"
        showSearch={{ optionFilterProp: "label" }}
        loading={typesQuery.isLoading}
        notFoundContent="Không có loại hình phù hợp"
        options={withAll(
          { value: 0, label: "Tất cả loại hình" },
          types,
          locationTypeId
            ? { value: locationTypeId, label: `Loại hình #${locationTypeId}` }
            : undefined,
        )}
        value={locationTypeId ?? 0}
        onChange={(value: number) => onChange({ locationTypeId: value || undefined })}
      />
      <Select
        className="admin-report-filter__select"
        aria-label="Tỉnh"
        showSearch={{ optionFilterProp: "label" }}
        loading={provincesQuery.isLoading}
        notFoundContent="Không có tỉnh phù hợp"
        options={withAll(
          { value: "", label: "Tất cả tỉnh" },
          provinces,
          province ? { value: province, label: province } : undefined,
        )}
        value={province ?? ""}
        onChange={(value: string) => onChange({ province: value || undefined })}
      />
    </Flex>
  );
}
