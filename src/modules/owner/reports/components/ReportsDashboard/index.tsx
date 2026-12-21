import {
  Alert,
  Card,
  Col,
  Empty,
  Row,
  Skeleton,
  Space,
  Table,
  Typography,
} from "antd";
import {
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  RiseOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@app/providers";
import { KpiMetricCard, type KpiTone } from "@shared/components";
import type {
  ReportCustomerPoint,
  ReportData,
  TopLocationReport,
} from "@shared/types";
import { formatCurrency } from "@shared/utils";
import "./styles.scss";

interface ReportsDashboardProps {
  data?: ReportData;
  isError: boolean;
  isLoading: boolean;
}

const toneIcon: Record<KpiTone, React.ReactNode> = {
  blue: <RiseOutlined />,
  green: <CheckCircleOutlined />,
  orange: <ClockCircleOutlined />,
  red: <WarningOutlined />,
};

const customerColumns: ColumnsType<ReportCustomerPoint> = [
  {
    title: "Khách hàng",
    dataIndex: "customerName",
    key: "customerName",
    render: (value: string) => (
      <Typography.Text strong>{value}</Typography.Text>
    ),
  },
  {
    title: "Lượt đặt",
    dataIndex: "bookings",
    key: "bookings",
    width: 110,
    align: "right",
    render: (value: number) => <span className="tabular-nums">{value}</span>,
  },
  {
    title: "Doanh thu",
    dataIndex: "revenue",
    key: "revenue",
    width: 150,
    align: "right",
    render: (value: number) => (
      <Typography.Text strong className="tabular-nums">
        {formatCurrency(value)}
      </Typography.Text>
    ),
  },
  {
    title: "Gần nhất",
    dataIndex: "lastBookingDate",
    key: "lastBookingDate",
    width: 125,
    align: "left",
    render: (value: string) => (
      <span className="tabular-nums">{value || "-"}</span>
    ),
  },
];

const locationColumns: ColumnsType<TopLocationReport> = [
  {
    title: "Địa điểm",
    dataIndex: "locationName",
    key: "locationName",
    render: (value: string) => (
      <Typography.Text strong>{value}</Typography.Text>
    ),
  },
  {
    title: "Lượt đặt",
    dataIndex: "bookings",
    key: "bookings",
    width: 110,
    align: "right",
    render: (value: number) => <span className="tabular-nums">{value}</span>,
  },
  {
    title: "Doanh thu",
    dataIndex: "revenue",
    key: "revenue",
    width: 150,
    align: "right",
    render: (value: number) => (
      <Typography.Text strong className="tabular-nums">
        {formatCurrency(value)}
      </Typography.Text>
    ),
  },
];

export function ReportsDashboard({
  data,
  isError,
  isLoading,
}: ReportsDashboardProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const statusColors = isDark
    ? ["#fb7185", "#38bdf8", "#34d399", "#fbbf24", "#a78bfa", "#94a3b8"]
    : ["#e11d48", "#0ea5e9", "#10b981", "#f59e0b", "#8b5cf6", "#64748b"];
  const revenueColor = isDark ? "#fb7185" : "#e11d48";
  const bookingColor = isDark ? "#38bdf8" : "#0ea5e9";
  const occupancyColor = isDark ? "#fbbf24" : "#f59e0b";
  const gridColor = isDark ? "#27272a" : "#e4e4e7";
  const axisColor = isDark ? "#a1a1aa" : "#71717a";
  const tooltipStyle = {
    background: isDark ? "#1e1e24" : "#ffffff",
    border: `1px solid ${isDark ? "#3f3f46" : "#e4e4e7"}`,
    borderRadius: 10,
    boxShadow: "var(--cms-shadow-popover)",
    color: isDark ? "#fafafa" : "#09090b",
    fontSize: 13,
  };

  if (isLoading) {
    return <Skeleton active paragraph={{ rows: 10 }} />;
  }

  if (isError || !data) {
    return <Alert type="error" message="Không thể tải báo cáo." showIcon />;
  }

  return (
    <Space direction="vertical" size={20} className="reports-stack">
      <Row gutter={[16, 16]}>
        {data.metrics.map((metric) => (
          <Col xs={24} sm={12} xl={6} key={metric.label}>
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

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <Card
            className="reports-chart-card"
            title="Doanh thu, booking và tỷ lệ lấp đầy"
          >
            {data.trendSeries.length === 0 ? (
              <Empty description="Chưa có dữ liệu xu hướng." />
            ) : (
              <div className="reports-chart-card__canvas">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={data.trendSeries}
                    margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="ownerReportRevenueGradient"
                        x1="0"
                        x2="0"
                        y1="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor={revenueColor}
                          stopOpacity={0.32}
                        />
                        <stop
                          offset="95%"
                          stopColor={revenueColor}
                          stopOpacity={0.02}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke={gridColor}
                      strokeDasharray="4 4"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      stroke={axisColor}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      yAxisId="revenue"
                      stroke={axisColor}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `${Number(value) / 1000000}tr`}
                    />
                    <YAxis
                      yAxisId="rate"
                      orientation="right"
                      stroke={axisColor}
                      tickFormatter={(value) => `${value}%`}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value, name) => {
                        if (name === "revenue") {
                          return [formatCurrency(Number(value)), "Doanh thu"];
                        }

                        if (name === "occupancy") {
                          return [`${value}%`, "Tỷ lệ lấp đầy"];
                        }

                        return [value, "Booking"];
                      }}
                    />
                    <Area
                      yAxisId="revenue"
                      type="monotone"
                      dataKey="revenue"
                      stroke={revenueColor}
                      strokeWidth={3}
                      fill="url(#ownerReportRevenueGradient)"
                    />
                    <Bar
                      yAxisId="rate"
                      dataKey="bookings"
                      fill={bookingColor}
                      radius={[6, 6, 0, 0]}
                    />
                    <Line
                      yAxisId="rate"
                      type="monotone"
                      dataKey="occupancy"
                      stroke={occupancyColor}
                      strokeWidth={3}
                      dot={{ r: 3 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24} xl={8}>
          <Card className="reports-chart-card" title="Trạng thái booking / phòng">
            {data.statusBreakdown.length === 0 ? (
              <Empty description="Chưa có dữ liệu trạng thái." />
            ) : (
              <>
                <div className="reports-chart-card__compact">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.statusBreakdown}
                        dataKey="value"
                        nameKey="label"
                        innerRadius={58}
                        outerRadius={88}
                        paddingAngle={3}
                      >
                        {data.statusBreakdown.map((item, index) => (
                          <Cell
                            key={item.status}
                            fill={statusColors[index % statusColors.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="reports-chart-card__legend">
                  {data.statusBreakdown.map((item, index) => (
                    <div
                      className="reports-chart-card__legend-item"
                      key={item.status}
                    >
                      <span
                        style={{
                          backgroundColor:
                            statusColors[index % statusColors.length],
                        }}
                      />
                      <Typography.Text>{item.label}</Typography.Text>
                      <Typography.Text strong>{item.value}</Typography.Text>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <Card className="reports-chart-card" title="Top phòng theo doanh thu">
            {data.topLocations.length === 0 ? (
              <Empty description="Chưa có dữ liệu phòng." />
            ) : (
              <>
                <div className="reports-chart-card__compact">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.topLocations}
                      layout="vertical"
                      margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        stroke={gridColor}
                        strokeDasharray="4 4"
                        horizontal={false}
                      />
                      <XAxis type="number" hide />
                      <YAxis
                        type="category"
                        dataKey="locationName"
                        width={120}
                        stroke={axisColor}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value) => [
                          formatCurrency(Number(value)),
                          "Doanh thu",
                        ]}
                      />
                      <Bar
                        dataKey="revenue"
                        fill={revenueColor}
                        radius={[0, 6, 6, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <Table
                  rowKey="locationId"
                  className="app-data-table"
                  scroll={{ x: "max-content" }}
                  columns={locationColumns}
                  dataSource={data.topLocations}
                  pagination={false}
                  size="small"
                />
              </>
            )}
          </Card>
        </Col>

        <Col xs={24} xl={12}>
          <Card
            className="reports-chart-card"
            title="Khách hàng đặt phòng gần đây"
          >
            <Table
              rowKey="customerId"
              className="app-data-table"
              scroll={{ x: "max-content" }}
              columns={customerColumns}
              dataSource={data.recentCustomers}
              locale={{
                emptyText: <Empty description="Chưa có dữ liệu khách hàng." />,
              }}
              pagination={false}
              size="middle"
            />
          </Card>
        </Col>
      </Row>
    </Space>
  );
}
