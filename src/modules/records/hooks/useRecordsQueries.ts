import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App } from 'antd'
import type { CmsSection, ListRecordsParams, RecordStatus, UserRole } from '../../../shared/types'
import type { CreateRoomRequest, RoomListItem } from '../api'
import { cmsService, roomsApi } from '../api'
import { recordsQueryKeys } from './queryKeys'

export const useDashboard = (role: UserRole, hostId?: string) =>
  useQuery({
    queryKey: recordsQueryKeys.dashboard(role, hostId),
    queryFn: () => cmsService.getDashboard(role, hostId),
  })

export const useCmsRecords = (params: ListRecordsParams, enabled = true) =>
  useQuery({
    queryKey:
      params.section === 'rooms'
        ? recordsQueryKeys.rooms(params.role)
        : recordsQueryKeys.records(params),
    queryFn: async () => {
      if (params.section !== 'rooms') {
        return await cmsService.listRecords(params)
      }

      const response = await roomsApi.listRooms(params.role)
      const keyword = params.search?.trim().toLowerCase()

      return response.data
        .map((room) => mapRoomToRecord(room, params.role))
        .filter((room) => !params.status || room.status === params.status)
        .filter((room) => {
          if (!keyword) {
            return true
          }

          return [room.title, room.subtitle, room.owner].some((value) =>
            value.toLowerCase().includes(keyword),
          )
        })
    },
    enabled,
  })

export const useRoomTypes = (enabled = true) =>
  useQuery({
    queryKey: recordsQueryKeys.roomTypes(),
    queryFn: () => roomsApi.getLocationTypes(),
    enabled,
  })

export const useRoomServices = (enabled = true) =>
  useQuery({
    queryKey: recordsQueryKeys.roomServices(),
    queryFn: () => roomsApi.getServices(),
    enabled,
  })

export const useCreateRoomService = () => {
  const queryClient = useQueryClient()
  const { message } = App.useApp()

  return useMutation({
    mutationFn: (name: string) => roomsApi.createService(name),
    onSuccess: async () => {
      message.success('Da tao dich vu moi.')
      await queryClient.invalidateQueries({ queryKey: recordsQueryKeys.roomServices() })
    },
    onError: () => {
      message.error('Khong tao duoc dich vu. Vui long thu lai.')
    },
  })
}

export const useCreateRoom = () => {
  const queryClient = useQueryClient()
  const { message } = App.useApp()

  return useMutation({
    mutationFn: (request: CreateRoomRequest) => roomsApi.createRoom(request),
    onSuccess: async () => {
      message.success('Da tao phong.')
      await queryClient.invalidateQueries({ queryKey: recordsQueryKeys.roomsRoot() })
      await queryClient.invalidateQueries({ queryKey: recordsQueryKeys.recordsRoot() })
      await queryClient.invalidateQueries({ queryKey: recordsQueryKeys.dashboardRoot() })
      await queryClient.invalidateQueries({ queryKey: recordsQueryKeys.reportsRoot() })
    },
    onError: () => {
      message.error('Khong tao duoc phong. Vui long kiem tra thong tin va thu lai.')
    },
  })
}

export const useUpdateRecordStatus = (section: CmsSection) => {
  const queryClient = useQueryClient()
  const { message } = App.useApp()

  return useMutation({
    mutationFn: ({ recordId, status }: { recordId: string; status: RecordStatus }) =>
      cmsService.updateRecordStatus(section, recordId, status),
    onSuccess: async () => {
      message.success('Đã cập nhật trạng thái.')
      await queryClient.invalidateQueries({ queryKey: recordsQueryKeys.recordsRoot() })
      await queryClient.invalidateQueries({ queryKey: recordsQueryKeys.dashboardRoot() })
      await queryClient.invalidateQueries({ queryKey: recordsQueryKeys.reportsRoot() })
    },
    onError: (error: Error) => {
      message.error(error.message)
    },
  })
}

const resolveMediaUrl = (url?: string | null) => {
  if (!url) {
    return undefined
  }

  if (/^https?:\/\//i.test(url)) {
    return url
  }

  const baseURL = import.meta.env.VITE_API_BASE_URL || ''

  return `${baseURL}${url}`
}

const mapRoomToRecord = (room: RoomListItem, role: UserRole) => ({
  id: String(room.id),
  title: room.name,
  subtitle: [
    room.type?.name,
    `${room.area} m2`,
    room.address?.district,
    room.address?.province,
  ]
    .filter(Boolean)
    .join(' - '),
  owner: role === 'host' ? 'Chu phong' : `Owner #${room.id}`,
  status: 'active' as const,
  amount: room.price,
  date: room.createdAt,
  thumbnailUrl: resolveMediaUrl(room.thumbnailMedia?.url),
  statusReadonly: true,
})
