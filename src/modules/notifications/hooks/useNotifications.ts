import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notificationsApi } from '../api'
import { notificationsQueryKey } from './queryKeys'

export const useNotifications = () =>
  useQuery({
    queryKey: notificationsQueryKey,
    queryFn: () => notificationsApi.listCurrentUserNotifications(),
  })

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (notificationId: number) => notificationsApi.markRead(notificationId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationsQueryKey })
    },
  })
}
