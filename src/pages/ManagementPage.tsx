import { Button, Card, Input, Select, Space } from 'antd'
import { useMemo, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { useCurrentAccess } from '../hooks/useCurrentAccess'
import { useCmsRecords, useUpdateRecordStatus } from '../hooks/useCmsQueries'
import { RecordsTable } from '../modules/records/RecordsTable'
import { cmsService } from '../services/cmsService'
import { PageHeader } from '../shared/PageHeader'
import type { CmsSection, RecordStatus } from '../types/cms'
import { statusLabel } from '../utils/status'
import './ManagementPage.scss'

const validSections: CmsSection[] = [
  'hosts',
  'rooms',
  'users',
  'bookings',
  'calendar',
  'customers',
  'revenue',
  'payments',
  'refunds',
  'payouts',
  'complaints',
  'moderation',
  'audit-logs',
  'settings',
  'notifications',
]

export function ManagementPage() {
  const params = useParams()
  const { role, hostId } = useCurrentAccess()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<RecordStatus | undefined>()
  const section = params.section as CmsSection | undefined

  const isValidSection = section ? validSections.includes(section) : false
  const meta = section && isValidSection ? cmsService.getSectionMeta(section) : undefined
  const queryParams = useMemo(
    () => ({
      section: section ?? 'rooms',
      role,
      hostId,
      search,
      status,
    }),
    [hostId, role, search, section, status],
  )
  const recordsQuery = useCmsRecords(queryParams)
  const updateStatus = useUpdateRecordStatus(section ?? 'rooms')

  if (!section || !meta || !isValidSection) {
    return <Navigate to="../dashboard" replace />
  }

  return (
    <>
      <PageHeader
        title={meta.title}
        description={meta.description}
        extra={
          meta.primaryAction ? (
            <Button type="primary" disabled>
              {meta.primaryAction}
            </Button>
          ) : undefined
        }
      />
      <Card className="management-card">
        <Space className="management-toolbar" wrap>
          <Input.Search
            allowClear
            placeholder="Tìm kiếm theo tên, mô tả hoặc phụ trách"
            onSearch={setSearch}
            onChange={(event) => {
              if (!event.target.value) {
                setSearch('')
              }
            }}
          />
          <Select
            allowClear
            placeholder="Lọc trạng thái"
            value={status}
            onChange={setStatus}
            options={meta.statusOptions.map((item) => ({
              value: item,
              label: statusLabel[item],
            }))}
            className="management-toolbar__status"
          />
        </Space>
        <RecordsTable
          meta={meta}
          records={recordsQuery.data ?? []}
          isLoading={recordsQuery.isLoading}
          updatingId={updateStatus.variables?.recordId}
          onStatusChange={(recordId, nextStatus) => updateStatus.mutate({ recordId, status: nextStatus })}
        />
      </Card>
    </>
  )
}
