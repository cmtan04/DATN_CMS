import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App } from 'antd'
import { cmsService } from '../services/cmsService'
import type { CmsSection, ListRecordsParams, RecordStatus, UserRole } from '../types/cms'

export const cmsQueryKeys = {
  dashboard: (role: UserRole, hostId?: string) => ['dashboard', role, hostId] as const,
  records: (params: ListRecordsParams) => ['records', params] as const,
}

export const useDashboard = (role: UserRole, hostId?: string) =>
  useQuery({
    queryKey: cmsQueryKeys.dashboard(role, hostId),
    queryFn: () => cmsService.getDashboard(role, hostId),
  })

export const useCmsRecords = (params: ListRecordsParams) =>
  useQuery({
    queryKey: cmsQueryKeys.records(params),
    queryFn: () => cmsService.listRecords(params),
  })

export const useUpdateRecordStatus = (section: CmsSection) => {
  const queryClient = useQueryClient()
  const { message } = App.useApp()

  return useMutation({
    mutationFn: ({ recordId, status }: { recordId: string; status: RecordStatus }) =>
      cmsService.updateRecordStatus(section, recordId, status),
    onSuccess: async () => {
      message.success('Đã cập nhật trạng thái.')
      await queryClient.invalidateQueries({ queryKey: ['records'] })
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (error: Error) => {
      message.error(error.message)
    },
  })
}
