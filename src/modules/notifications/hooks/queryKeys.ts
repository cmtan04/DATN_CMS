export const notificationsQueryKeys = {
  all: ['notifications'] as const,
  me: () => [...notificationsQueryKeys.all, 'me'] as const,
}

export const notificationsQueryKey = notificationsQueryKeys.me()
