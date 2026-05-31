import { lazy, Suspense } from 'react'
import { Alert, Card, Col, Empty, List, Row, Skeleton, Space, Statistic, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import type { DashboardData } from '../../../shared/types'
import { statusColor, statusLabel } from '../../../shared/utils'
import './DashboardSummary.scss'

const DashboardCharts = lazy(() =>
  import('./DashboardCharts').then((module) => ({ default: module.DashboardCharts })),
)

interface DashboardSummaryProps {
  data?: DashboardData
  isLoading: boolean
  isError: boolean
}

const metricToneClass = {
  blue: 'dashboard-metric--blue',
  green: 'dashboard-metric--green',
  orange: 'dashboard-metric--orange',
  red: 'dashboard-metric--red',
}

export function DashboardSummary({ data, isLoading, isError }: DashboardSummaryProps) {
  if (isLoading) {
    return <Skeleton active paragraph={{ rows: 8 }} />
  }

  if (isError || !data) {
    return <Alert type="error" message="Không thể tải dashboard." showIcon />
  }

  return (
    <Space direction="vertical" size={20} className="cms-stack">
      <Row gutter={[16, 16]}>
        {data.metrics.map((metric) => (
          <Col xs={24} sm={12} xl={6} key={metric.label}>
            <Card className={`dashboard-metric ${metricToneClass[metric.tone]}`}>
              <Statistic title={metric.label} value={metric.value} />
              <Typography.Text type="secondary">{metric.trend}</Typography.Text>
            </Card>
          </Col>
        ))}
      </Row>
      <Suspense fallback={<Skeleton active paragraph={{ rows: 6 }} />}>
        <DashboardCharts trendSeries={data.trendSeries} statusBreakdown={data.statusBreakdown} />
      </Suspense>
      <Card className="dashboard-activity" title="Hoạt động gần đây">
        {data.recentRecords.length === 0 ? (
          <Empty description="Chưa có hoạt động phù hợp." />
        ) : (
          <List
            dataSource={data.recentRecords}
            renderItem={(item) => (
              <List.Item>
                <List.Item.Meta
                  title={item.title}
                  description={`${item.subtitle} · ${dayjs(item.date).format('DD/MM/YYYY')}`}
                />
                <Tag color={statusColor[item.status]}>{statusLabel[item.status]}</Tag>
              </List.Item>
            )}
          />
        )}
      </Card>
    </Space>
  )
}
