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
import type { DashboardStatusPoint, DashboardTrendPoint } from "@shared/types";
import { formatCurrency } from "@shared/utils";
import "./styles.scss";

interface DashboardChartsProps {
  trendSeries: DashboardTrendPoint[];
  statusBreakdown: DashboardStatusPoint[];
}

const statusColors = [
  "#4f8cff",
  "#20c997",
  "#f59f00",
  "#ff6b6b",
  "#a78bfa",
  "#22d3ee",
];

export function DashboardCharts({
  trendSeries,
  statusBreakdown,
}: DashboardChartsProps) {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} xl={16}>
        <Card className="dashboard-chart-card" title="Doanh thu và đặt phòng toàn sàn">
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
                      <stop offset="5%" stopColor="#4f8cff" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#4f8cff" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient
                      id="adminBookingGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#20c997" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#20c997" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="#22304a"
                    strokeDasharray="4 4"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    stroke="#91a1ba"
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    yAxisId="revenue"
                    stroke="#91a1ba"
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${Number(value) / 1000000}tr`}
                  />
                  <YAxis yAxisId="bookings" orientation="right" hide />
                  <Tooltip
                    contentStyle={{
                      background: "#101827",
                      border: "1px solid #253654",
                      borderRadius: 8,
                    }}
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
                    stroke="#4f8cff"
                    strokeWidth={3}
                    fill="url(#adminRevenueGradient)"
                  />
                  <Area
                    yAxisId="bookings"
                    type="monotone"
                    dataKey="bookings"
                    stroke="#20c997"
                    strokeWidth={3}
                    fill="url(#adminBookingGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </Col>
      <Col xs={24} xl={8}>
        <Card className="dashboard-chart-card" title="Phân bổ trạng thái">
          {statusBreakdown.length === 0 ? (
            <Empty description="Chưa có dữ liệu trạng thái." />
          ) : (
            <div className="dashboard-chart-card__split">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={statusBreakdown}
                    dataKey="value"
                    nameKey="label"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {statusBreakdown.map((item, index) => (
                      <Cell
                        key={item.status}
                        fill={statusColors[index % statusColors.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "#101827",
                      border: "1px solid #253654",
                      borderRadius: 8,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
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
                    <Typography.Text strong>{item.value}</Typography.Text>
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
