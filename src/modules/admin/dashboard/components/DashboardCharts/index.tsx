import { Card, Col, Empty, Row, Typography } from "antd";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@app/providers";
import type { DashboardStatusPoint, DashboardTrendPoint } from "@shared/types";
import { formatCurrency } from "@shared/utils";
import "./styles.scss";

interface DashboardChartsProps {
  trendSeries: DashboardTrendPoint[];
  statusBreakdown: DashboardStatusPoint[];
}

export function DashboardCharts({
  trendSeries,
  statusBreakdown,
}: DashboardChartsProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const statusColors = isDark
    ? ["#fb7185", "#38bdf8", "#34d399", "#fbbf24", "#a78bfa", "#94a3b8"]
    : ["#e11d48", "#0284c7", "#059669", "#d97706", "#7c3aed", "#64748b"];
  const revenueColor = isDark ? "#fb7185" : "#e11d48";
  const bookingColor = isDark ? "#38bdf8" : "#0284c7";
  const gridColor = isDark ? "#27272a" : "#e4e4e7";
  const axisColor = isDark ? "#a1a1aa" : "#71717a";
  const totalStatus = statusBreakdown.reduce((sum, item) => sum + item.value, 0);
  const tooltipStyle = {
    background: isDark ? "#1e1e24" : "#ffffff",
    border: `1px solid ${isDark ? "#3f3f46" : "#e4e4e7"}`,
    borderRadius: 10,
    boxShadow: "var(--cms-shadow-popover)",
    color: isDark ? "#fafafa" : "#09090b",
    fontSize: 13,
  };

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} xl={16}>
        <Card
          className="dashboard-chart-card"
          title="Doanh thu và đặt phòng toàn sàn"
          extra={
            <div className="dashboard-chart-card__pills">
              <span className="dashboard-chart-card__pill">
                <span
                  className="dashboard-chart-card__dot"
                  style={{ backgroundColor: revenueColor }}
                />
                Doanh thu
              </span>
              <span className="dashboard-chart-card__pill">
                <span
                  className="dashboard-chart-card__dot"
                  style={{ backgroundColor: bookingColor }}
                />
                Đặt phòng
              </span>
            </div>
          }
        >
          {trendSeries.length === 0 ? (
            <Empty description="Chưa có dữ liệu xu hướng." />
          ) : (
            <div className="dashboard-chart-card__canvas">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={trendSeries}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="adminRevenueGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor={revenueColor} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={revenueColor} stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient
                      id="adminBookingGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor={bookingColor} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={bookingColor} stopOpacity={0.01} />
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
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    yAxisId="revenue"
                    stroke={axisColor}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${Number(value) / 1000000}tr`}
                  />
                  <YAxis yAxisId="bookings" orientation="right" hide />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value, name) =>
                      name === "revenue"
                        ? [formatCurrency(Number(value)), "Doanh thu"]
                        : [value, "Đặt phòng"]
                    }
                  />
                  <Area
                    yAxisId="revenue"
                    type="monotone"
                    dataKey="revenue"
                    stroke={revenueColor}
                    strokeWidth={2.5}
                    fill="url(#adminRevenueGradient)"
                  />
                  <Area
                    yAxisId="bookings"
                    type="monotone"
                    dataKey="bookings"
                    stroke={bookingColor}
                    strokeWidth={2.5}
                    fill="url(#adminBookingGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </Col>
      <Col xs={24} xl={8}>
        <Card
          className="dashboard-chart-card"
          title="Phân bổ trạng thái"
          extra={
            <span className="dashboard-chart-card__total tabular-nums">
              {totalStatus} mục
            </span>
          }
        >
          {statusBreakdown.length === 0 ? (
            <Empty description="Chưa có dữ liệu trạng thái." />
          ) : (
            <div className="dashboard-chart-card__split">
              <div className="dashboard-chart-card__donut-wrap">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={statusBreakdown}
                      dataKey="value"
                      nameKey="label"
                      innerRadius={62}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {statusBreakdown.map((item, index) => (
                        <Cell
                          key={item.status}
                          fill={statusColors[index % statusColors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="dashboard-chart-card__donut-center">
                  <span className="dashboard-chart-card__donut-value tabular-nums">
                    {totalStatus}
                  </span>
                  <span className="dashboard-chart-card__donut-label">Tổng</span>
                </div>
              </div>
              <div className="dashboard-chart-card__legend">
                {statusBreakdown.map((item, index) => (
                  <div
                    className="dashboard-chart-card__legend-item"
                    key={item.status}
                  >
                    <span
                      style={{
                        backgroundColor:
                          statusColors[index % statusColors.length],
                      }}
                    />
                    <Typography.Text>{item.label}</Typography.Text>
                    <Typography.Text strong className="tabular-nums">
                      {item.value}
                    </Typography.Text>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </Col>
    </Row>
  );
}
