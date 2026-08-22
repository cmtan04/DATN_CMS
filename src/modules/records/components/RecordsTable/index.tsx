import { Button, Empty, Image, Select, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import type { CmsRecord, RecordStatus, SectionMeta } from '@shared/types'
import { formatCurrency, statusColor, statusLabel } from '@shared/utils'
import './styles.scss'

interface RecordsTableProps {
  meta: SectionMeta
  records: CmsRecord[]
  isLoading: boolean
  updatingId?: string
  onStatusChange: (recordId: string, status: RecordStatus) => void
}

export function RecordsTable({
  meta,
  records,
  isLoading,
  updatingId,
  onStatusChange,
}: RecordsTableProps) {
  const columns: ColumnsType<CmsRecord> = [
    {
      title: 'Thông tin',
      dataIndex: 'title',
      key: 'title',
      render: (_, record) => (
        <Space size={12} align="start">
          {record.thumbnailUrl ? (
            <Image
              src={record.thumbnailUrl}
              alt={record.title}
              width={64}
              height={48}
              preview={false}
              className="records-table__thumbnail"
            />
          ) : null}
          <Space direction="vertical" size={0}>
            <Typography.Text strong>{record.title}</Typography.Text>
            <Typography.Text type="secondary">{record.subtitle}</Typography.Text>
          </Space>
        </Space>
      ),
    },
    {
      title: 'Phụ trách',
      dataIndex: 'owner',
      key: 'owner',
      responsive: ['md'],
    },
    {
      title: 'Giá trị',
      dataIndex: 'amount',
      key: 'amount',
      responsive: ['lg'],
      render: (value?: number) => (value ? formatCurrency(value) : '-'),
    },
    {
      title: 'Ngày',
      dataIndex: 'date',
      key: 'date',
      width: 130,
      render: (value: string) => dayjs(value).format('DD/MM/YYYY'),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 170,
      render: (value: RecordStatus) => <Tag color={statusColor[value]}>{statusLabel[value]}</Tag>,
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 220,
      render: (_, record) => (
        record.statusReadonly ? (
          <Typography.Text type="secondary">Chua ho tro doi trang thai</Typography.Text>
        ) : (
          <Select
            value={record.status}
            options={(record.availableStatuses ?? meta.statusOptions).map((status) => ({
              value: status,
              label: statusLabel[status],
            }))}
            onChange={(status) => onStatusChange(record.id, status)}
            disabled={updatingId === record.id}
            loading={updatingId === record.id}
            className="records-table__status-select"
          />
        )
      ),
    },
  ]

  return (
    <Table
      rowKey="id"
      columns={columns}
      dataSource={records}
      loading={isLoading}
      locale={{ emptyText: <Empty description="Không có dữ liệu phù hợp." /> }}
      pagination={{ pageSize: 8, showSizeChanger: false }}
      footer={() => (
        <Button type="link" disabled>
          Xuất báo cáo
        </Button>
      )}
      scroll={{ x: 860 }}
      className="records-table"
    />
  )
}
