import { useState } from 'react'
import { Alert, Button, Card } from 'antd'
import { Navigate } from 'react-router-dom'
import { PageHeader } from '../../../shared/components'
import type { CmsSection } from '../../../shared/types'
import { useAuth } from '../../auth/hooks'
import { getUserHostId, getUserRoleName } from '../../auth/utils/role'
import { CreateRoomModal } from '../components/CreateRoomModal'
import { RecordsTable } from '../components/RecordsTable'
import { RecordsToolbar } from '../components/RecordsToolbar'
import {
  useCreateRoom,
  useCreateRoomService,
  useRecordsManagement,
  useRoomServices,
  useRoomTypes,
} from '../hooks'
import './ManagementPage.scss'

interface ManagementPageProps {
  section: CmsSection
}

export function ManagementPage({ section: routeSection }: ManagementPageProps) {
  const [isCreateRoomOpen, setIsCreateRoomOpen] = useState(false)
  const { user } = useAuth()
  const role = getUserRoleName(user?.userRole) ?? 'host'
  const hostId = getUserHostId(user)
  const shouldLoadRoomOptions = routeSection === 'rooms' && role === 'host'
  const roomTypesQuery = useRoomTypes(shouldLoadRoomOptions)
  const roomServicesQuery = useRoomServices(shouldLoadRoomOptions)
  const createRoomService = useCreateRoomService()
  const createRoom = useCreateRoom()
  const {
    section,
    meta,
    status,
    setSearch,
    setStatus,
    isAllowedSection,
    recordsQuery,
    updateStatus,
  } = useRecordsManagement({
    section: routeSection,
    role,
    hostId,
  })

  if (!section || !meta) {
    return <Navigate to="../dashboard" replace />
  }

  if (!isAllowedSection) {
    return <Navigate to="/unauthorized" replace />
  }

  const canCreateRoom = section === 'rooms' && role === 'host'

  return (
    <>
      <PageHeader
        title={meta.title}
        description={meta.description}
        extra={
          meta.primaryAction && canCreateRoom ? (
            <Button type="primary" onClick={() => setIsCreateRoomOpen(true)}>
              {meta.primaryAction}
            </Button>
          ) : meta.primaryAction ? (
            <Button type="primary" disabled>
              {meta.primaryAction}
            </Button>
          ) : undefined
        }
      />
      <Card className="management-card">
        <RecordsToolbar
          status={status}
          statusOptions={meta.statusOptions}
          onSearchChange={setSearch}
          onStatusChange={setStatus}
        />
        {recordsQuery.isError ? (
          <Alert type="error" message="Không tìm thấy danh sách dữ liệu." showIcon />
        ) : (
          <RecordsTable
            meta={meta}
            records={recordsQuery.data ?? []}
            isLoading={recordsQuery.isLoading}
            updatingId={updateStatus.isPending ? updateStatus.variables?.recordId : undefined}
            onStatusChange={(recordId, nextStatus) =>
              updateStatus.mutate({ recordId, status: nextStatus })
            }
          />
        )}
      </Card>
      {canCreateRoom ? (
        <CreateRoomModal
          open={isCreateRoomOpen}
          roomTypes={roomTypesQuery.data ?? []}
          services={roomServicesQuery.data ?? []}
          isLoadingOptions={roomTypesQuery.isLoading || roomServicesQuery.isLoading}
          isSubmitting={createRoom.isPending}
          isCreatingService={createRoomService.isPending}
          onClose={() => setIsCreateRoomOpen(false)}
          onCreateService={(name) => createRoomService.mutateAsync(name)}
          onSubmit={async (request) => {
            await createRoom.mutateAsync(request)
          }}
        />
      ) : null}
    </>
  )
}
