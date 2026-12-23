import { useState } from "react";
import { App as AntdApp, Button } from "antd";
import { DownloadOutlined } from "@ant-design/icons";
import { PageHeader, ReportPeriodPicker } from "@shared/components";
import { useReportFilter } from "@shared/hooks";
import { reportsApi } from "../../api";
import { ReportsDashboard } from "../../components";
import { useAdminReports } from "../../hooks";
import "./styles.scss";

export function AdminReportsPage() {
  const { message } = AntdApp.useApp();
  const {
    filter: { fromDate, toDate },
    update,
  } = useReportFilter();
  const period = { fromDate, toDate };
  const reportsQuery = useAdminReports(period);
  const [exporting, setExporting] = useState(false);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await reportsApi.exportCsv(period);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `admin-revenue-report_${fromDate}_${toDate}.csv`;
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
    <div className="admin-reports-page">
      <PageHeader
        title="Xem báo cáo"
        description="Theo dõi doanh thu, booking, phòng và khách hàng trên toàn hệ thống."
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
      <ReportPeriodPicker {...period} onChange={update} />
      <ReportsDashboard
        data={reportsQuery.data}
        isLoading={reportsQuery.isLoading}
        isError={reportsQuery.isError}
      />
    </div>
  );
}
