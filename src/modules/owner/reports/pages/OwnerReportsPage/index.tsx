import { useState } from "react";
import { App as AntdApp, Button, Flex, Select } from "antd";
import { DownloadOutlined } from "@ant-design/icons";
import { PageHeader, ReportPeriodPicker } from "@shared/components";
import { useReportFilter } from "@shared/hooks";
import { useAuth } from "@modules/auth/hooks";
import { getUserOwnerId } from "@modules/auth/utils/role";
import { useLocationList } from "@modules/owner/locations/hooks";
import { reportsApi } from "../../api";
import { ReportsDashboard } from "../../components";
import { useOwnerReports } from "../../hooks";
import "./styles.scss";

const ALL_PLACES = 0;

export function OwnerReportsPage() {
  const { user } = useAuth();
  const { message } = AntdApp.useApp();
  const ownerId = getUserOwnerId(user);
  const {
    filter: { fromDate, toDate, locationId },
    update,
  } = useReportFilter();
  const filter = { fromDate, toDate, locationId };
  const reportsQuery = useOwnerReports(filter, ownerId);
  // ponytail: the first 100 places; search on the server when owners have more.
  const placesQuery = useLocationList({ page: 1, limit: 100 });
  const places = [
    { value: ALL_PLACES, label: "Tất cả địa điểm" },
    ...(placesQuery.data?.data ?? []).map(({ id, title }) => ({
      value: Number(id),
      label: title,
    })),
  ];
  // A link may name a place that is not in the list.
  if (locationId && !placesQuery.isLoading && !places.some(({ value }) => value === locationId)) {
    places.push({ value: locationId, label: `Địa điểm #${locationId}` });
  }
  const [exporting, setExporting] = useState(false);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await reportsApi.exportCsv(filter);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `owner-revenue-report_${fromDate}_${toDate}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      message.success("Đã xuất báo cáo CSV.");
    } catch {
      message.error("Không thể xuất báo cáo CSV.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="owner-reports-page">
      <PageHeader
        title="Xem báo cáo"
        description="Theo dõi doanh thu, booking, phòng và khách hàng của chủ phòng."
        extra={
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            loading={exporting}
            onClick={() => void handleExportCsv()}
          >
            Xuất báo cáo CSV
          </Button>
        }
      />
      <Flex wrap gap={12}>
        <ReportPeriodPicker fromDate={fromDate} toDate={toDate} onChange={update} />
        <Select
          className="owner-reports-page__place"
          aria-label="Địa điểm"
          showSearch={{ optionFilterProp: "label" }}
          loading={placesQuery.isLoading}
          notFoundContent="Không có địa điểm phù hợp"
          options={places}
          value={locationId ?? ALL_PLACES}
          onChange={(value: number) => update({ locationId: value || undefined })}
        />
      </Flex>
      <ReportsDashboard
        data={reportsQuery.data}
        isLoading={reportsQuery.isLoading}
        isError={reportsQuery.isError}
      />
    </div>
  );
}
