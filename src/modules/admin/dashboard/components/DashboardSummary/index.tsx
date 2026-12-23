import {
  Alert,
  Card,
  Col,
  Empty,
  List,
  Row,
  Skeleton,
  Space,
  Tag,
} from "antd";
import {
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  RiseOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { KpiMetricCard, type KpiTone } from "@shared/components";
import type { DashboardData } from "@shared/types";
import { statusColor, statusLabel } from "@shared/utils";
import { DashboardCharts } from "../DashboardCharts";
import "./styles.scss";

interface DashboardSummaryProps {
  data?: DashboardData;
  isLoading: boolean;
  isError: boolean;
}

const toneIcon: Record<KpiTone, React.ReactNode> = {
  blue: <RiseOutlined />,
  green: <CheckCircleOutlined />,
  orange: <ClockCircleOutlined />,
  red: <WarningOutlined />,
};

export function DashboardSummary({
  data,
  isLoading,
  isError,
}: DashboardSummaryProps) {
  if (isLoading) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  if (isError || !data) {
    return <Alert type="error" message="Không thể tải dashboard." showIcon />;
  }

  return (
    <Space direction="vertical" size={20} className="cms-stack">
      <Row gutter={[16, 16]}>
        {data.metrics.map((metric) => (
          <Col
            xs={24}
            sm={12}
            // Sample data has four cards, the API six.
            xl={data.metrics.length > 4 ? 8 : 6}
            key={metric.label}
          >
            <KpiMetricCard
              label={metric.label}
              value={metric.value}
              trend={metric.trend}
              tone={metric.tone}
              icon={toneIcon[metric.tone] ?? <CalendarOutlined />}
            />
          </Col>
        ))}
      </Row>
      <DashboardCharts
        trendSeries={data.trendSeries}
        statusBreakdown={data.statusBreakdown}
      />

      <Card className="dashboard-activity" title="Đơn đặt gần đây (mọi kỳ)">
        {data.recentRecords.length === 0 ? (
          <Empty description="Chưa có hoạt động phù hợp." />
        ) : (
          <List
            dataSource={data.recentRecords}
            renderItem={(item) => (
              <List.Item className="dashboard-activity__item">
                <List.Item.Meta
                  title={item.title}
                  description={`${item.subtitle} · ${dayjs(item.date).format(
                    "DD/MM/YYYY",
                  )}`}
                />
                <Tag color={statusColor[item.status]}>
                  {statusLabel[item.status]}
                </Tag>
              </List.Item>
            )}
          />
        )}
      </Card>
    </Space>
  );
}
